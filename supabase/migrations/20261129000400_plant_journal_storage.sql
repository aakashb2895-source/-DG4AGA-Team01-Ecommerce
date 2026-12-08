-- PlantWISE: Plant Growth Journal Storage
-- Private image storage and user-specific access policies.

BEGIN;

-- Create private storage bucket.

INSERT INTO storage.buckets (
    id,
    name,
    public,
    file_size_limit,
    allowed_mime_types
)
VALUES (
    'plant-journal',
    'plant-journal',
    false,
    5242880,
    ARRAY[
        'image/jpeg',
        'image/png',
        'image/webp'
    ]
);

-- Allow users to view their own journal photographs.

CREATE POLICY "Users view own journal photos"
ON storage.objects
AS PERMISSIVE
FOR SELECT
TO authenticated
USING (
    bucket_id = 'plant-journal'
    AND (storage.foldername(name))[1] =
        (SELECT auth.uid())::text
);

-- Allow users to upload their own journal photographs.

CREATE POLICY "Users upload own journal photos"
ON storage.objects
AS PERMISSIVE
FOR INSERT
TO authenticated
WITH CHECK (
    bucket_id = 'plant-journal'
    AND (storage.foldername(name))[1] =
        (SELECT auth.uid())::text
);

-- Allow users to delete their own journal photographs.

CREATE POLICY "Users delete own journal photos"
ON storage.objects
AS PERMISSIVE
FOR DELETE
TO authenticated
USING (
    bucket_id = 'plant-journal'
    AND (storage.foldername(name))[1] =
        (SELECT auth.uid())::text
);

COMMIT;
