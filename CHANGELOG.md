# Changelog

Todas as mudanças relevantes do Divvi são documentadas aqui.

## [0.3.0] — 2026-07-03

### Corrigido
- **Cofre de senhas agora funciona entre dispositivos.** O salt e o verificador são replicados em `user_metadata` no Supabase e reconciliados a cada login. Antes, um segundo dispositivo via o cofre como "desativado" e reativá-lo gerava um salt novo — inutilizando permanentemente as senhas já criptografadas. Cofres criados antes desta versão são migrados automaticamente na primeira sessão.
- **Data de pagamento (`paid_at`) passou a ser registrada** ao marcar/desmarcar cotas e no "Marcar mês pago". Antes só o flag `paid` era gravado e o histórico perdia a data real.
- **Divisão sem resíduo de centavos.** A função `populate_cycle_from_grants` distribui o resto do arredondamento na primeira cota (R$ 20 ÷ 3 = 6,66 + 6,67 + 6,67), e o cálculo exibido no app usa o mesmo critério. Requer a migração `supabase/004_cycle_unique_and_fair_rounding.sql`.
- **Ciclos não duplicam mais** quando duas abas abrem o mesmo mês: a criação virou `upsert` sobre um índice único `(household_id, year, month)` (migração 004).
- **Trocar de mês rapidamente não mistura mais dados**: respostas antigas do servidor são descartadas.
- **Tema claro:** o menu do perfil e o seletor de mês usavam fundo escuro fixo; agora seguem o tema.

### Adicionado
- **"Esqueci minha senha"** na tela de login, com envio de link por email e tela de redefinição de senha (evento `PASSWORD_RECOVERY`). Antes, quem esquecia a senha ficava sem saída.
- **Diálogos de confirmação próprios** no lugar do `confirm()` do navegador, com botão destrutivo destacado e descrição clara das consequências (excluir serviço, excluir pessoa, remover cota, importar planilha, desativar cofre, quitar mês).
- **Tela de erro recuperável** (Error Boundary): exceções de interface mostram um aviso com botão de recarregar em vez de página branca.
- **Cabeçalhos de segurança** no Worker (CSP, HSTS, X-Frame-Options, Referrer-Policy, Permissions-Policy) — mitigação de XSS para um app que lida com senhas.

### Melhorado
- **Acessibilidade:** foco visível de teclado em toda a interface (`:focus-visible`), modais com `role="dialog"`/`aria-modal` e retorno de foco, toasts anunciados por leitores de tela (`aria-live`), respeito ao `prefers-reduced-motion` do sistema.
- **Ícones SVG** consistentes (editar/excluir/remover) no lugar dos glifos de texto `⚙` e `×`; ações destrutivas em tom próprio.

## [0.2.0]

- Versão inicial publicada: serviços com credenciais e cofre, pessoas, acessos com duração, ciclos mensais com cotas, cobrança via WhatsApp + Pix Copia e Cola com QR, visão anual, histórico por pessoa, PWA.
