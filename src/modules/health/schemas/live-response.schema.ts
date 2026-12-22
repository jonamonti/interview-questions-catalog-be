import { z } from "zod";

export const liveResponseSchema = z
  .object({ status: z.literal("ok") })
  .meta({ id: "LiveStatus" });

export type LiveResponse = z.infer<typeof liveResponseSchema>;
