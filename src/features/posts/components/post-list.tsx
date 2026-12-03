import { Card, CardBody } from "@/components/ui/card";
import { LoadMoreLink } from "@/components/ui/load-more-link";
import type { PostView } from "../queries";
import { PostCard, type Viewer } from "./post-card";

export function PostList({
  posts,
  viewer,
  moreHref,
  emptyText = "Encara no hi ha publicacions.",
}: {
  posts: PostView[];
  viewer: Viewer;
  /** URL amb més publicacions (?mostra=N). Sense valor: no n'hi ha més. */
  moreHref?: string;
  emptyText?: string;
}) {
  if (posts.length === 0) {
    return (
      <Card>
        <CardBody className="text-center text-tinta-suau">{emptyText}</CardBody>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      {posts.map((post) => (
        <PostCard key={post.id} post={post} viewer={viewer} />
      ))}
      {moreHref ? (
        <LoadMoreLink href={moreHref}>Carrega publicacions anteriors</LoadMoreLink>
      ) : (
        <p className="py-2 text-center text-xs text-tinta-suau">No hi ha més publicacions 🌊</p>
      )}
    </div>
  );
}
