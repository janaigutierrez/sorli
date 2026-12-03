"use client";

import { useEffect, useRef } from "react";
import { markAuthorSeen, markFeedSeen } from "../actions";

/**
 * Es marca com a "vist" DESPRÉS de pintar la pàgina: així les insígnies
 * de novetats es veuen aquesta vegada i desapareixen la propera.
 */
export function MarkFeedSeen() {
  const done = useRef(false);
  useEffect(() => {
    if (done.current) return;
    done.current = true;
    void markFeedSeen();
  }, []);
  return null;
}

export function MarkAuthorSeen({ authorId }: { authorId: string }) {
  const done = useRef<string | null>(null);
  useEffect(() => {
    if (done.current === authorId) return;
    done.current = authorId;
    void markAuthorSeen(authorId);
  }, [authorId]);
  return null;
}
