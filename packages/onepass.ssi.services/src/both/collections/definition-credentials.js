import SimpleSchema from "simpl-schema"
SimpleSchema.extendOptions(["autoform", "index", "unique", "denyInsert", "denyUpdate"])

VerifiableCredentials = new Mongo.Collection("credentials", {
  idGeneration: "MONGO"
})

const userMiniSchema = new SimpleSchema({
  uid: {
    type: String,
    optional: true
  },
  uname: {
    type: String,
    optional: true,
    label: "Username"
  },
  uavatar: {
    type: String,
    optional: true
  }
})

const CredentialsSchema = new SimpleSchema({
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
  status: {
    type: String,
    optional: false,
    defaultValue: "pending",
    allowedValues: ["pending", "verified", "expired", "error"]
  },
  credentialId: {
    type: String,
    optional: false
  },
  presentationId: {
    type: Object,
    optional: false,
    blackbox: true
  },
  format: {
    type: String,
    optional: false
  },
  disclosures: {
    type: Object,
    optional: true,
    blackbox: true
  },
  rawDocument: {
    type: Object,
    optional: true,
    blackbox: true
  },
  parsedDocument: {
    type: Object,
    optional: false,
    blackbox: true
  },
  document: {
    type: String,
    optional: false,
    blackbox: true
  },
  options: {
    type: Object,
    optional: true,
    blackbox: true
  },
  createdBy: {
    type: userMiniSchema,
    optional: false
  }
})

VerifiableCredentials.attachSchema(CredentialsSchema)

if (Meteor.isServer) {
  // Collection2 already does schema checking
  // Add custom permission rules if needed

  VerifiableCredentials.allow({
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
