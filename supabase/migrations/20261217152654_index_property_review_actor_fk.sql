create index if not exists property_private_details_reviewed_by_idx on public.property_private_details (reviewed_by) where reviewed_by is not null;
