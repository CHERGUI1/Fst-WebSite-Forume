-- Allow external links (e.g., Google Drive, OneDrive, Mega) for courses, TD, and exams
-- in addition to uploaded files, while guaranteeing each resource has either a file or a link.

alter table public.resources
  drop constraint if exists resources_file_or_link;

alter table public.resources
  add constraint resources_file_or_link check (
    (category = 'youtube' and external_url is not null and file_path is null)
    or (
      category <> 'youtube'
      and (
        (file_path is not null and external_url is null)
        or (external_url is not null and file_path is null)
      )
    )
  );
