import { z } from "zod";
import {
  NOTE_ACCEPTED_VERSIONS,
  NOTE_SOURCE_PROVIDERS,
  NOTE_SOURCE_TYPES,
  type Json,
} from "@/lib/types";

const jsonValueSchema: z.ZodType<Json> = z.lazy(() =>
  z.union([
    z.string(),
    z.number(),
    z.boolean(),
    z.null(),
    z.array(jsonValueSchema),
    z.record(z.string(), jsonValueSchema),
  ]),
);

const sourceMetadataSchema = z
  .record(z.string(), jsonValueSchema)
  .default({});

export const createNoteSchema = z.object({
  originalText: z.string().trim().max(20000).optional(),
  sourceMetadata: sourceMetadataSchema.optional(),
  sourceProvider: z.enum(NOTE_SOURCE_PROVIDERS),
  sourceType: z.enum(NOTE_SOURCE_TYPES),
  title: z.string().trim().max(120).optional(),
});

export const updateNoteSchema = z.object({
  originalText: z.string().trim().max(20000).optional(),
  sourceMetadata: sourceMetadataSchema.optional(),
  title: z.string().trim().max(120).optional(),
});

export const acceptVersionSchema = z.object({
  version: z.enum(NOTE_ACCEPTED_VERSIONS),
});
