# ADR 0001: Portas pequenas e estado em JSON

**Status:** aceito.

## Contexto

Fabricantes não compartilham um formato de releases. Queremos comparar
releases e testar o comportamento quando uma fonte cai, sem testes de rede.

## Decisão

O domínio usa apenas retratos em memória. O caso de uso depende das portas
`FirmwareSource` e `ReleaseStore`; a CLI escolhe os adapters. Registrar fonte
no código/flags evita acrescentar uma linguagem de configuração no MVP.
Uma fonte verificada substitui apenas o próprio retrato; falhas e fontes não
consultadas não o substituem. Uma rodada sem fonte válida não grava estado
nem sinaliza sucesso.

O estado é JSON validado e substituído atomicamente. A demo é padrão para
permitir uma primeira execução offline; `--livtra` escolhe a fonte real.
Não usamos parser HTML genérico no runtime: o adapter aceita somente o
cartão e o histórico reconhecíveis e falha quando perde os marcadores
esperados. As dependências instaladas são apenas ferramentas de build,
teste e lint.

## Consequências

Novas fontes mudam só os adapters e a composição. Um redesenho da Livtra
pode exigir atualizar o parser e a fixture. JSON é suficiente para execução
manual; processos concorrentes no mesmo arquivo não são suportados.
