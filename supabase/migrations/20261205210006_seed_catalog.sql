-- Starter catalog. Admins can edit or deactivate all of this from the admin panel.

insert into public.specialties (name)
values
  ('Strength'), ('Fat Loss'), ('Muscle Building'), ('Nutrition'), ('Mobility'),
  ('Endurance'), ('Rehabilitation'), ('Beginner Coaching')
on conflict do nothing;

insert into public.service_packages (trainer_id, kind, name, description, price, currency, duration_weeks)
select null, 'trainer_program', 'Monthly Program by a Trainer',
  'Your trainer builds a complete 4-week training and nutrition calendar from scratch, tailored to your profile.',
  49, 'USD', 4
where not exists (select 1 from public.service_packages where name = 'Monthly Program by a Trainer');

insert into public.service_packages (trainer_id, kind, name, description, price, currency, duration_weeks)
select null, 'trainer_coaching', 'Monthly Coaching',
  'A trainer-built 4-week program plus weekly check-ins, progress reviews, messaging and program adjustments.',
  99, 'USD', 4
where not exists (select 1 from public.service_packages where name = 'Monthly Coaching');
