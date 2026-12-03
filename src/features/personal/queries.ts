import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Tables } from "@/types/database";

export type WishItem = Tables<"wishlist_items">;
export type Song = Tables<"songs">;
export type Playlist = Tables<"playlists">;

export async function getWishlist(ownerId: string): Promise<WishItem[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("wishlist_items")
    .select("*")
    .eq("owner_id", ownerId)
    .order("created_at", { ascending: false });
  return data ?? [];
}

export async function getMusic(ownerId: string) {
  const supabase = await createClient();
  const [songs, playlists] = await Promise.all([
    supabase.from("songs").select("*").eq("owner_id", ownerId).order("created_at", { ascending: false }),
    supabase.from("playlists").select("*").eq("owner_id", ownerId).order("created_at", { ascending: false }),
  ]);
  return { songs: songs.data ?? [], playlists: playlists.data ?? [] };
}

export type SongWithOwner = Song & {
  owner: { id: string; username: string; display_name: string; avatar_path: string | null } | null;
};

/** Últimes cançons compartides per tota la colla. */
export async function getRecentSongs(limit = 5): Promise<SongWithOwner[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("songs")
    .select("*, owner:profiles!songs_owner_id_fkey(id, username, display_name, avatar_path)")
    .order("created_at", { ascending: false })
    .limit(limit)
    .returns<SongWithOwner[]>();
  return data ?? [];
}

export type PlaylistWithOwner = Playlist & { owner: SongWithOwner["owner"] };

export async function getRecentPlaylists(limit = 20): Promise<PlaylistWithOwner[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("playlists")
    .select("*, owner:profiles!playlists_owner_id_fkey(id, username, display_name, avatar_path)")
    .order("created_at", { ascending: false })
    .limit(limit)
    .returns<PlaylistWithOwner[]>();
  return data ?? [];
}
