"use client";

import { useMemo, useOptimistic, useRef, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/form";
import { KittenIcon } from "@/components/ui/kitten-icon";
import { MemberAvatar, MemberLink } from "@/features/profiles/components/member-link";
import type { CommentView } from "../queries";
import { addComment, deleteComment, setCommentLike, setLike } from "../actions";
import type { Viewer } from "./post-card";

type Like = { user_id: string; username: string; display_name: string };
type Comment = CommentView & { dateLabel: string };

/** Comentaris de primer nivell visibles abans de "Mostra'n més". */
const VISIBLE_THREADS = 2;
/** A partir d'aquest nivell ja no se sagna més (al mòbil quedaria massa estret). */
const MAX_INDENT = 3;

export function PostFooter({
  postId,
  wallOwnerId,
  viewer,
  likes,
  comments,
  dateSlot,
}: {
  postId: string;
  wallOwnerId: string;
  viewer: Viewer;
  likes: Like[];
  comments: Comment[];
  dateSlot: ReactNode;
}) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [optimisticLiked, setOptimisticLiked] = useOptimistic(likes.some((l) => l.user_id === viewer.id));
  const [composerOpen, setComposerOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const commentBox = useRef<HTMLTextAreaElement>(null);

  // Arbre de comentaris: fills agrupats per pare.
  const { roots, childrenOf, byId } = useMemo(() => {
    const childrenOf = new Map<string, Comment[]>();
    const byId = new Map(comments.map((c) => [c.id, c]));
    const roots: Comment[] = [];
    const sorted = [...comments].sort((a, b) => a.created_at.localeCompare(b.created_at));
    for (const c of sorted) {
      if (c.parent_id && byId.has(c.parent_id)) {
        childrenOf.set(c.parent_id, [...(childrenOf.get(c.parent_id) ?? []), c]);
      } else {
        roots.push(c);
      }
    }
    return { roots, childrenOf, byId };
  }, [comments]);

  function toggleLike() {
    const next = !optimisticLiked;
    startTransition(async () => {
      setOptimisticLiked(next);
      const res = await setLike(postId, next);
      if (!res.ok) window.alert(res.error);
      router.refresh();
    });
  }

  const hiddenThreads = expanded ? [] : roots.slice(0, Math.max(0, roots.length - VISIBLE_THREADS));
  const visibleRoots = expanded ? roots : roots.slice(-VISIBLE_THREADS);
  const countThread = (c: Comment): number =>
    1 + (childrenOf.get(c.id) ?? []).reduce((n, k) => n + countThread(k), 0);
  const hiddenCount = hiddenThreads.reduce((n, c) => n + countThread(c), 0);

  const othersWhoLike = likes.filter((l) => l.user_id !== viewer.id);
  const showBox = likes.length > 0 || optimisticLiked || comments.length > 0 || composerOpen;
  const ctx: ThreadCtx = { postId, wallOwnerId, viewer, childrenOf, byId };

  return (
    <div className="mt-1.5">
      <p className="flex flex-wrap items-center gap-x-1 text-xs text-tinta-suau">
        {dateSlot}
        <span aria-hidden>·</span>
        <button
          type="button"
          onClick={toggleLike}
          aria-pressed={optimisticLiked}
          className="inline-flex items-center gap-0.5 text-sorli-700 hover:underline"
        >
          <KittenIcon filled={optimisticLiked} />
          {optimisticLiked ? "Ja no m'agrada" : "M'agrada"}
        </button>
        <span aria-hidden>·</span>
        <button
          type="button"
          className="text-sorli-700 hover:underline"
          onClick={() => {
            setComposerOpen(true);
            requestAnimationFrame(() => commentBox.current?.focus());
          }}
        >
          Comenta
        </button>
      </p>

      {showBox ? (
        <div className="mt-2 space-y-px">
          {optimisticLiked || othersWhoLike.length > 0 ? (
            <p className="flex items-center gap-1 bg-sorli-50 px-2 py-1 text-xs">
              <KittenIcon filled />
              <span>
                <LikesText liked={optimisticLiked} others={othersWhoLike} />
              </span>
            </p>
          ) : null}

          {hiddenCount > 0 ? (
            <button
              type="button"
              onClick={() => setExpanded(true)}
              className="block w-full bg-sorli-50 px-2 py-1.5 text-left text-xs font-bold text-sorli-700 hover:underline"
            >
              💬 Mostra {hiddenCount === 1 ? "1 comentari anterior" : `els ${hiddenCount} comentaris anteriors`}
            </button>
          ) : null}

          {visibleRoots.map((c) => (
            <CommentThread key={c.id} comment={c} depth={0} ctx={ctx} />
          ))}

          <div className="bg-sorli-50 px-2 py-1.5">
            <CommentForm postId={postId} parentId={null} textareaRef={commentBox} />
          </div>
        </div>
      ) : null}
    </div>
  );
}

type ThreadCtx = {
  postId: string;
  wallOwnerId: string;
  viewer: Viewer;
  childrenOf: Map<string, Comment[]>;
  byId: Map<string, Comment>;
};

/** Un comentari i, a sota, les seves respostes (recursiu). */
function CommentThread({ comment, depth, ctx }: { comment: Comment; depth: number; ctx: ThreadCtx }) {
  const replies = ctx.childrenOf.get(comment.id) ?? [];
  // Més enllà de MAX_INDENT, no sagnem més però indiquem a qui es respon.
  const replyingTo = depth > MAX_INDENT && comment.parent_id ? ctx.byId.get(comment.parent_id)?.author : undefined;

  return (
    <div>
      <CommentItem comment={comment} ctx={ctx} replyingTo={replyingTo?.display_name} />
      {replies.length > 0 ? (
        <div className={depth < MAX_INDENT ? "ml-6 space-y-px border-l-2 border-sorli-100 pt-px sm:ml-8" : "space-y-px pt-px"}>
          {replies.map((r) => (
            <CommentThread key={r.id} comment={r} depth={depth + 1} ctx={ctx} />
          ))}
        </div>
      ) : null}
    </div>
  );
}

function LikesText({ liked, others }: { liked: boolean; others: Like[] }) {
  const shown = others.slice(0, 2);
  const rest = others.length - shown.length;
  const names: ReactNode[] = [
    ...(liked ? ["A tu"] : []),
    ...shown.map((l) => (
      <MemberLink
        key={l.user_id}
        member={{ id: l.user_id, username: l.username, display_name: l.display_name, avatar_path: null }}
      />
    )),
  ];
  if (rest > 0) names.push(`${rest} ${rest === 1 ? "persona" : "persones"} més`);

  const count = names.length;
  const total = (liked ? 1 : 0) + others.length;
  return (
    <>
      {liked ? null : "A "}
      {names.map((n, i) => (
        <span key={i}>
          {i > 0 ? (i === count - 1 ? " i " : ", ") : null}
          {n}
        </span>
      ))}
      {liked && total === 1 ? " t'agrada això." : total === 1 ? " li agrada això." : " els agrada això."}
    </>
  );
}

function CommentItem({ comment, ctx, replyingTo }: { comment: Comment; ctx: ThreadCtx; replyingTo?: string }) {
  const router = useRouter();
  const [replying, setReplying] = useState(false);
  const [pending, startTransition] = useTransition();
  const { viewer, wallOwnerId, postId } = ctx;
  const canDelete = viewer.id === comment.author_id || viewer.id === wallOwnerId || viewer.role === "admin";

  const iLike = comment.likes.some((l) => l.user_id === viewer.id);
  const [optimisticLiked, setOptimisticLiked] = useOptimistic(iLike);
  const likeCount = comment.likes.length + (optimisticLiked === iLike ? 0 : optimisticLiked ? 1 : -1);
  const likers = comment.likes.map((l) => l.display_name).join(", ");

  function toggleLike() {
    const next = !optimisticLiked;
    startTransition(async () => {
      setOptimisticLiked(next);
      const res = await setCommentLike(comment.id, next);
      if (!res.ok) window.alert(res.error);
      router.refresh();
    });
  }

  return (
    <>
      <div className={`flex gap-2 bg-sorli-50 px-2 py-1.5 ${pending ? "opacity-60" : ""}`}>
        <MemberAvatar member={comment.author} size="xs" />
        <div className="min-w-0 text-sm">
          <MemberLink member={comment.author} />{" "}
          {replyingTo ? <span className="text-xs text-tinta-suau">▸ {replyingTo} </span> : null}
          <span className="break-words whitespace-pre-line">{comment.body}</span>
          <span className="flex flex-wrap items-center gap-x-1 text-xs text-tinta-suau">
            {comment.dateLabel}
            <span aria-hidden>·</span>
            <button
              type="button"
              onClick={toggleLike}
              aria-pressed={optimisticLiked}
              className="inline-flex items-center gap-0.5 text-sorli-700 hover:underline"
            >
              {optimisticLiked ? "Ja no m'agrada" : "M'agrada"}
            </button>
            {likeCount > 0 ? (
              <span className="inline-flex items-center gap-0.5" title={likers}>
                <KittenIcon filled /> {likeCount}
              </span>
            ) : null}
            <span aria-hidden>·</span>
            <button type="button" className="text-sorli-700 hover:underline" onClick={() => setReplying((r) => !r)}>
              Respon
            </button>
            {canDelete ? (
              <>
                <span aria-hidden>·</span>
                <button
                  type="button"
                  className="text-sorli-700 hover:underline"
                  onClick={() => {
                    if (!window.confirm("Vols eliminar aquest comentari? També s'eliminaran les respostes.")) return;
                    startTransition(async () => {
                      const res = await deleteComment(comment.id);
                      if (!res.ok) window.alert(res.error);
                      router.refresh();
                    });
                  }}
                >
                  Elimina
                </button>
              </>
            ) : null}
          </span>
        </div>
      </div>
      {replying ? (
        <div className="bg-sorli-50 px-2 py-1.5 pl-10">
          <CommentForm
            postId={postId}
            parentId={comment.id}
            autoFocus
            placeholder={`Respon a ${comment.author.display_name}…`}
            onDone={() => setReplying(false)}
          />
        </div>
      ) : null}
    </>
  );
}

function CommentForm({
  postId,
  parentId,
  placeholder = "Escriu un comentari…",
  autoFocus,
  onDone,
  textareaRef,
}: {
  postId: string;
  parentId: string | null;
  placeholder?: string;
  autoFocus?: boolean;
  onDone?: () => void;
  textareaRef?: React.RefObject<HTMLTextAreaElement | null>;
}) {
  const router = useRouter();
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit() {
    if (!body.trim()) return;
    setError(null);
    startTransition(async () => {
      const res = await addComment({ postId, parentId, body });
      if (!res.ok) return setError(res.error);
      setBody("");
      onDone?.();
      router.refresh();
    });
  }

  return (
    <form
      className="flex items-start gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <div className="flex-1">
        <Textarea
          ref={textareaRef}
          aria-label={placeholder}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          onKeyDown={(e) => {
            // Enter envia, Maj+Enter fa salt de línia
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              submit();
            }
          }}
          placeholder={placeholder}
          autoFocus={autoFocus}
          maxLength={2000}
          disabled={pending}
          className="min-h-[26px] py-0.5 text-sm"
          rows={1}
        />
        {error ? <p className="text-xs text-perill">{error}</p> : null}
      </div>
      <Button type="submit" size="sm" disabled={pending || !body.trim()}>
        Envia
      </Button>
    </form>
  );
}
