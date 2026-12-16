-- Contas criadas fora do sistema (ex.: cadastro público do Supabase Auth, se estiver ligado)
-- nascem inativas: sem perfil ativo não há acesso a nada (RLS usa is_ativo()).
-- O administrador cria os acessos pela tela de Usuários, que já marca o perfil como ativo.
alter table public.profiles alter column ativo set default false;
