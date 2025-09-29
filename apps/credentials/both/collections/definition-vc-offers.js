import SimpleSchema from "simpl-schema"
SimpleSchema.extendOptions(["index", "unique", "denyInsert", "denyUpdate"])

OIDCVCOffers = new Mongo.Collection("OIDCVCOffers", {
  idGeneration: "MONGO"
})

const userMiniSchema = new SimpleSchema({
  uid: {
    type: String,
    optional: true,
    label: "User ID"
  },
  uname: {
    type: String,
    optional: true,
    label: "Username"
  },
  uavatar: {
    type: String,
    optional: true,
    label: "User avatar"
  }
})

const credentialMiniSchema = new SimpleSchema({
  cid: {
    type: String,
    optional: false,
    label: "Credential ObjectID"
  },
  cname: {
    type: String,
    optional: true,
    label: "Credential name"
  },
  fields: {
    type: Object,
    blackbox: true,
    optional: true,
    label: "Credential fields"
  },
  cdescription: {
    type: String,
    optional: true,
    label: "Credential description"
  }
})

const notificationConfigMiniSchema = new SimpleSchema({
  templateId: {
    type: String,
    optional: true
  },
  templateName: {
    type: String,
    optional: true
  },
  senderIdentity: {
    type: String,
    optional: true
  }
})

const OIDCVCOffersSchema = new SimpleSchema({
  createdAt: {
    type: Date,
    autoValue() {
      if (this.isInsert) {
        return new Date()
      }
      if (this.isUpsert) {
        return {
          $setOnInsert: new Date()
        }
      }
      this.unset() // Prevent user from supplying their own value
    }
  },
  // Force value to be current date (on server) upon update
  // and don't allow it to be set upon insert.
  updatedAt: {
    type: Date,
    autoValue() {
      if (this.isUpdate) {
        return new Date()
      }
    },
    denyInsert: true,
    optional: true
  },
  owner: {
    type: userMiniSchema,
    optional: true
  },
  owner_did: {
    type: String,
    optional: true
  },
  credentialSchema: {
    type: credentialMiniSchema,
    optional: true
  },
  issuer: {
    type: userMiniSchema,
    optional: false
  },
  issuer_profile: {
    type: String,
    optional: false
  },
  state: {
    type: String,
    optional: true
  },
  status: {
    type: String,
    optional: false,
    defaultValue: "pending",
    allowedValues: ["pending", "issued", "expired", "error", "revoked"]
  },
  url: {
    type: String,
    optional: true
  },
  session_id: {
    type: String,
    optional: true
  },
  code: {
    type: String,
    optional: true
  },
  QRCode: {
    type: String,
    optional: true
  },
  payload: {
    type: Object,
    optional: true,
    blackbox: true
  },
  response: {
    type: Object,
    optional: true,
    blackbox: true
  },
  notification_email: {
    type: String,
    optional: true
  },
  userPinRequired: {
    type: Boolean,
    optional: true
  },
  userPin: {
    type: String,
    optional: true
  },
  pinLength: {
    type: Number,
    optional: true
  },
  notificationConfig: {
    type: notificationConfigMiniSchema,
    optional: true
  },
  createdBy: {
    type: userMiniSchema,
    optional: false
  }
})

OIDCVCOffers.attachSchema(OIDCVCOffersSchema)

if (Meteor.isServer) {
  // Collection2 already does schema checking
  // Add custom permission rules if needed

  OIDCVCOffers.allow({
    insert() {
      return true
    },
    update() {
      return true
    },
    remove() {
      return true
    }
  })
}
