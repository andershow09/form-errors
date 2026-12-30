# Publicação de form-errors no npm

A publicação começa quando um mantenedor publica uma **GitHub Release estável** com tag `v2.x.y` ou `v3.x.y`. O merge na `master` executa apenas a CI. Criar uma tag, salvar um rascunho ou marcar uma release como prévia não publica o pacote.

## Configuração inicial no npm

Depois que `.github/workflows/publish.yml` estiver na `master`, um mantenedor com permissão de escrita e autenticação em dois fatores deve acessar [as configurações de form-errors](https://www.npmjs.com/package/form-errors/access) e cadastrar um **Trusted Publisher** do GitHub Actions.

| Campo | Valor |
|---|---|
| Organization or user | `andershow09` |
| Repository | `form-errors` |
| Workflow filename | `publish.yml` |
| Environment name | Deixar vazio |
| Allowed actions | Habilitar publicação direta com `npm publish` |

O workflow usa OIDC e gera a comprovação de origem do pacote. Mantenha a permissão de gerenciamento de dist-tags desabilitada. O processo não precisa de `NPM_TOKEN`. Consulte a [documentação de publicação confiável do npm](https://docs.npmjs.com/trusted-publishers/).

## Preparar uma versão

1. Em uma branch de trabalho, defina a mesma versão estável em `package.json` e `projects/ionic-form-errors/package.json`. Escolha uma versão inédita superior à apontada por `latest`. Atualize o changelog.
2. Sincronize o lockfile, execute os testes e inspecione os arquivos destinados à publicação.

   ```sh
   npm view form-errors dist-tags
   npm install --package-lock-only --ignore-scripts
   npm ci
   node --test scripts/verify-release.test.mjs
   npm run test:coverage
   npm run build
   npm pack ./dist/form-errors --dry-run --ignore-scripts
   ```

3. Revise a mudança em um PR e aguarde a aprovação da CI. Depois do merge, abra [Releases](https://github.com/andershow09/form-errors/releases/new) e crie a tag sobre o commit revisado na `master`. Para a versão `3.0.0`, use `v3.0.0`. Confirme a versão antes de publicar a release.
4. Acompanhe [Publish npm package](https://github.com/andershow09/form-errors/actions/workflows/publish.yml). Confira a versão e a origem no npm com `npm view form-errors@latest version dist.attestations` e confira as tags com `npm view form-errors dist-tags`.

O job de build verifica a origem da tag, os manifests, o registro, a cobertura, a compilação e a auditoria de nível crítico. O job com permissão de publicação recebe apenas o arquivo `.tgz` gerado de `dist/form-errors`. A validação local do pacote não testa a autenticação OIDC.

## Compatibilidade e recuperação

- A primeira publicação da v3 move `latest` para a v3. Aplicações na linha anterior podem continuar instalando `form-errors@2`. Depois disso, o workflow impede que uma release v2 faça `latest` retroceder.
- A linha `v1-legacy` e a tag npm `legacy` seguem separadas. Este workflow não publica versões v1.
- Se a publicação falhar, confira a versão no registro antes de repetir a execução. Se ela estiver ausente, corrija a configuração e reexecute o job. Se já estiver publicada, verifique as tags e use uma versão nova para qualquer alteração de conteúdo. Nunca mova uma tag de release já publicada.
