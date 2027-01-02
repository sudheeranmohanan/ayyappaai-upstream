import { useRef, useState, type RefObject } from 'react';
import type {
  FlatList,
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
} from 'react-native';

/** Scrolling down to within this distance of the end starts following again. */
const NEAR_END = 80;
/** Allows for rounding when the list is as far down as it goes. */
const AT_END = 8;
/** Rows drawn at a time while opening a conversation. */
const OPENING_BATCH = 50;
/** Ignores sub-pixel and rounding changes. */
const MIN_UPWARD_MOVE = 2;

interface FollowScrollOptions {
  listRef: RefObject<FlatList | null>;
  /** The last message. */
  latest: unknown;
  responding: boolean;
  /** True when opening an existing conversation, which starts at its latest message. */
  startAtEnd: boolean;
  animated: boolean;
}

/**
 * Keeps the end of a growing conversation in view, but only while the user is there.
 *
 * It scrolls when the content gets taller, which is once per new line and not once per
 * streamed piece. App scrolling only ever moves down, so any upward movement came from
 * the user, whether by touch, screen reader or mouse, and turns following off.
 */
export function useFollowScroll({
  listRef,
  latest,
  responding,
  startAtEnd,
  animated,
}: FollowScrollOptions) {
  const following = useRef(startAtEnd);
  /** True until the last message of a reopened conversation has been drawn. */
  const [opening, setOpening] = useState(startAtEnd);
  const dragging = useRef(false);
  /** Content grew under the user's finger, when scrolling would have fought them. */
  const missedGrowth = useRef(false);
  /** The last message when the content last grew. */
  const measured = useRef(latest);
  const offset = useRef(0);
  const contentHeight = useRef(0);
  const viewportHeight = useRef(0);
  const [hasUnseen, setHasUnseen] = useState(false);

  // FlatList's own scrollToEnd adds up row sizes, which are out of date while a row is
  // growing, and stops short. The measured content height is always current.
  const scrollToEnd = (withAnimation: boolean) =>
    listRef.current?.scrollToOffset({
      offset: Math.max(0, contentHeight.current - viewportHeight.current),
      animated: withAnimation,
    });

  return {
    /** New content arrived below while the user was reading something earlier. */
    hasUnseen,

    /** Call when the user sends something: they want to see what happens next. */
    follow() {
      following.current = true;
      setHasUnseen(false);
    },

    jumpToLatest() {
      following.current = true;
      setHasUnseen(false);
      scrollToEnd(animated);
    },

    /** Put this on the last row. Unlike the list's own events, it can't come too early. */
    onLastRowLayout: opening ? () => setOpening(false) : undefined,

    listProps: {
      scrollEventThrottle: 16,

      // Rows are drawn in batches from the top. Large ones, with a jump instead of an
      // animation after each, get to the end of a long conversation without a crawl.
      maxToRenderPerBatch: opening ? OPENING_BATCH : undefined,
      updateCellsBatchingPeriod: opening ? 0 : undefined,

      onLayout({ nativeEvent }: LayoutChangeEvent) {
        const { height } = nativeEvent.layout;
        const shrank = height < viewportHeight.current;
        viewportHeight.current = height;
        // The keyboard opened. Without this it would hide the latest message.
        if (shrank && following.current) {
          scrollToEnd(false);
        }
      },

      onContentSizeChange(_width: number, height: number) {
        const grew = height > contentHeight.current;
        // Growth between replies, with no new message, is a card changing height.
        const isNews = contentHeight.current > 0 && (responding || latest !== measured.current);
        contentHeight.current = height;
        if (!grew) {
          return;
        }
        measured.current = latest;
        if (!following.current) {
          if (isNews) {
            setHasUnseen(true);
          }
        } else if (dragging.current) {
          missedGrowth.current = true;
        } else {
          scrollToEnd(animated && !opening);
        }
      },

      onScroll({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) {
        const { contentOffset, contentSize, layoutMeasurement } = nativeEvent;
        const movedUp = contentOffset.y < offset.current - MIN_UPWARD_MOVE;
        const distance = contentSize.height - layoutMeasurement.height - contentOffset.y;
        offset.current = contentOffset.y;
        if (distance <= AT_END || (distance <= NEAR_END && !movedUp)) {
          // An untouched new conversation is also "at the end", but must not start moving.
          if (contentOffset.y > 0) {
            following.current = true;
          }
          setHasUnseen(false);
        } else if (movedUp) {
          following.current = false;
        }
      },

      onScrollBeginDrag() {
        dragging.current = true;
      },

      onScrollEndDrag() {
        dragging.current = false;
        if (missedGrowth.current && following.current) {
          scrollToEnd(animated);
        }
        missedGrowth.current = false;
      },
    },
  };
}
