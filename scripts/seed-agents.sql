-- Seed the 7 AI agents (our Game of Thrones marketing team)
-- Run this AFTER schema.sql to populate the agents table

INSERT OR REPLACE INTO agents (id, name, role) VALUES
  ('jon',       'Jon Snow',              'Boss'),
  ('tyrion',    'Tyrion Lannister',      'Content Writer'),
  ('varys',     'Lord Varys',            'Researcher'),
  ('daenerys',  'Daenerys Targaryen',    'Strategist'),
  ('arya',      'Arya Stark',            'Executor'),
  ('sansa',     'Sansa Stark',           'Designer'),
  ('sandor',    'Sandor Clegane',        'Devil''s Advocate');
