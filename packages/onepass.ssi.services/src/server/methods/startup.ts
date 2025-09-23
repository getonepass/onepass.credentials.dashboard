import { OID4VCIRestClient } from '@sphereon/ssi-sdk.oid4vci-issuer-rest-client'
import {
  createAgent,
  IDIDManager,
  IResolver,
  IDataStore,
  IDataStoreORM,
  IKeyManager,
  ICredentialPlugin,
} from '@veramo/core'

/*
const agent = createAgent<IOID4VCIRestClient>({
  plugins: [
    new OID4VCIRestClient({
      baseUrl: 'http://mini-m1.local:5003',
    }),
  ],
})

const request: IVCIClientCreateOfferUriRequestArgs = {
  baseUrl: 'http://localhost:3000',
  grants: {
    'urn:ietf:params:oauth:grant-type:pre-authorized_code': {
      'pre-authorized_code': '1234',
      user_pin_required: false,
    },
  },
  credentials: ['dbc2023'],
}

const result: IVCIClientCreateOfferUriResponse = await agent.vciClientCreateOfferUri(request)

console.log(result)
*/