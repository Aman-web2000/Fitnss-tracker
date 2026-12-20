CREATE TABLE "guide_videos" (
	"query" text PRIMARY KEY NOT NULL,
	"video_id" text,
	"fetched_at" timestamp with time zone DEFAULT now() NOT NULL
);
