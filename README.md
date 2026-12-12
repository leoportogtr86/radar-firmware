# Radar de Firmware

CLI em TypeScript para comparar versões de firmware com a última checagem. A
primeira execução apresenta todas as versões observadas; as próximas mostram
apenas as novas. A primeira fonte real é a Livtra Mosaic. A demo funciona sem
rede depois de instalar as dependências de desenvolvimento.

## Como rodar

Use Node.js 20.19+ ou 22.12+ para instalar e rodar as ferramentas de desenvolvimento.
O JavaScript compilado roda em Node.js 20+, sem dependências de runtime.
Use uma versão mantida do Node quando possível.

```bash
npm ci
npm run dev
npm run dev -- --source-file examples/releases.example.json --state state.json
npm run dev -- --livtra --state state.json --markdown
```

- **Sem flags:** usa a fonte sintética `exemplo`.
- **`--source-file ARQUIVO`:** lê um JSON de teste com `sourceId: "exemplo"`.
- **`--livtra`:** consulta a Mosaic. Pode ser combinada com `--source-file`
  para verificar as duas fontes na mesma rodada.
- **`--state ARQUIVO`:** seleciona o retrato local; padrão `state.json`.
  Se usar um nome diferente, mantenha esse arquivo fora do Git.
- **`--markdown`:** imprime só o boletim em stdout. Avisos e erros vão para
  stderr, então é possível redirecionar a saída com `> edicao.md`.
- **`--help`:** mostra as opções. Para executar o binário compilado, use
  `npm run build` e depois `node dist/cli.js --help`.

Para testar uma mudança, copie o exemplo para um arquivo temporário, aponte
`--source-file` para ele e use o mesmo estado em duas execuções. Alterar a
versão `1.1` para `1.2` faz apenas `1.2` aparecer no boletim da segunda rodada.

O adapter consulta a [página oficial de downloads da Mosaic](https://www.livtramusic.com/downloads?device=MOSAIC)
e lê o cartão de **firmware**, não o do editor ToneCommand. As notas, quando
existem, são um recorte dos três primeiros itens do changelog de cada versão,
no idioma do fabricante. O link abre a página do fabricante, não um download.
Sem histórico reconhecível, a checagem acusa erro em vez de substituir o
retrato por uma lista vazia. O histórico reflete apenas o que o fabricante
mostra; uma remoção dali não prova que o firmware tenha sido revogado.

## Arquitetura

- `src/domain`: identidade e diff puros. A chave une ID da fonte e versão
  literal, sem ordenar os rótulos como números.
- `src/application`: portas, verificação de múltiplas fontes e apresentação
  dos resultados. Não depende de rede nem de armazenamento.
- `src/infrastructure`: fonte JSON, leitura da página da Mosaic e estado
  gravado em arquivo por substituição atômica.
- `src/cli.ts`: interpreta as flags, escolhe os adapters e separa saída normal
  de diagnóstico.

Falha de uma fonte não apaga seus dados antigos. Uma fonte não selecionada
também mantém seu retrato. Se pelo menos uma fonte respondeu, a CLI sai com
código 0 e avisa sobre falhas parciais. Se todas falharam, ou se o estado
estiver ilegível ou não puder ser salvo, sai com código 1. O estado
corrompido não é sobrescrito. Execute uma checagem por vez por arquivo de
estado.

## Como adicionar uma fonte

Implemente `FirmwareSource` em `src/infrastructure/`, com um `id` estável,
e monte-a na CLI. Cada release deve repetir esse ID em `sourceId`; data,
link e notas são opcionais. Use fixture offline para testar o parse.
Quando a fonte estiver inacessível ou a resposta não for reconhecível,
lance um erro. Retorne uma lista vazia somente se a fonte confirmar que não
há releases. O domínio não precisa mudar.

## Qualidade

```bash
npm ci
npm run typecheck
npm run lint
npm run format:check
npm test
npm run build
```

O GitHub Actions repete essa sequência em pushes na main e em pull requests.
Os testes não acessam a internet. Veja a [decisão de arquitetura](docs/adr/0001-ports-and-adapters.md).

## Roadmap

Adicionar adaptadores para UltraRig/M-Vave e Hotone. A CLI é manual:
não agenda checagens, não envia notificações e não baixa firmware.

Licença: MIT.
