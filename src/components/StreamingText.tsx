import { useEffect, useRef } from 'react';

interface StreamingTextProps {
  content: string;
  isStreaming: boolean;
  className?: string;
  scrollContainerRef?: React.RefObject<HTMLDivElement>;
}

export default function StreamingText({ content, isStreaming, className = '', scrollContainerRef }: StreamingTextProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const scrollTarget = scrollContainerRef?.current || containerRef.current;
    if (scrollTarget) {
      scrollTarget.scrollTop = scrollTarget.scrollHeight;
    }
  }, [content, isStreaming, scrollContainerRef]);

  return (
    <div
      ref={containerRef}
      className={`whitespace-pre-wrap break-words ${className}`}
    >
      {content}
      {isStreaming && (
        <span className="inline-block w-2 h-5 ml-1 bg-cyan-400 animate-pulse align-text-bottom" />
      )}
    </div>
  );
}
