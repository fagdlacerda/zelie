-- =====================================================================
-- Zeliê — MARCA do produto (uso interno: aparece só no painel)
-- Rode DEPOIS do 13. Pode rodar de novo sem problema.
--
-- Vazio = sem marca informada. O site não mostra este campo, mas ele fica na
-- tabela produtos, que é pública: não usar para anotar nada sigiloso.
-- =====================================================================

alter table produtos add column if not exists marca text;
alter table produtos drop constraint if exists produtos_marca_check;
alter table produtos add constraint produtos_marca_check check (length(btrim(marca)) between 1 and 60);

-- marcas lidas no rótulo das fotos (não troca o que já estiver preenchido)
update produtos set marca = 'Forbelle' where marca is null and id in (36,37,38,39,40,41,43,44,45,47,49,51,53);
update produtos set marca = 'Videlli'  where marca is null and id in (42,46,48,50,52,55);
