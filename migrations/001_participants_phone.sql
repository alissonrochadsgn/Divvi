-- Divvi — adiciona o WhatsApp do participante (usado para abrir a cobrança direto na conversa).
-- Rode no SQL Editor do Supabase do projeto do Divvi (bfsbcakjendmesvujdld).
-- Aditiva e segura: coluna opcional, não afeta dados existentes.

alter table public.participants
  add column if not exists phone text;

comment on column public.participants.phone is
  'Telefone/WhatsApp do participante (formato livre). Normalizado para wa.me no app.';
