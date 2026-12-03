import type { Enums } from "@/types/database";

/** Text de cada tipus de notificació (després del nom de qui la provoca). */
export const NOTIFICATION_TEXT: Record<Enums<"notification_type">, string> = {
  wall_post: "ha escrit al teu mur.",
  comment: "ha comentat una publicació teva.",
  reply: "ha respost al teu comentari.",
  like: "li agrada la teva publicació.",
  comment_like: "li agrada el teu comentari.",
};
