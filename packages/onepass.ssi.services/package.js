Package.describe({
  name: "onepass:ssi.services",
  summary: "SSI Issuer/Verifier integration",
  version: "0.9.0",
  git: "https://github.com/Cores-ts/onepass.ssi.services.git"
})

Package.onUse(api => {
  api.versionsFrom("2.12")
  api.use("ecmascript")
  api.use('typescript')
  api.use(["blaze", "reactive-dict", "templating", "jquery"], "client")
  api.use(["http", "mongo", "aldeed:collection2"], "server")
  api.use([
    "logging",
    "iron:router",
    "aldeed:collection2",
    "aldeed:schema-deny",
    "jquery",
    "onepass:vault.secrets"
  ])

  Npm.depends({
    "simpl-schema": "3.2.0",
    "@meteorjs/eslint-config-meteor": "1.0.5",
    "@sphereon/ssi-sdk.oid4vci-issuer-rest-client": "0.18.1",
    "@sphereon/ssi-sdk.siopv2-oid4vp-rp-rest-client": "0.18.1",
    "@veramo/core": "5.6.0",
    "did-jwt": "7.4.7",
    "slugify": "1.6.6"
  })

  api.mainModule('client.js', 'client')
  api.mainModule('server.js', 'server')

  //Collections
  api.export("VerifiableCredentials")
  api.export("OIDCVPRequests")
  api.export("OIDCVCOffers")
  api.export("PresentationDefinitions")
})
