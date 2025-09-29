import SimpleSchema from "simpl-schema"
SimpleSchema.extendOptions(["autoform", "index", "unique", "denyInsert", "denyUpdate"])

OIDCVPRequests = new Mongo.Collection("OIDCVPRequests", {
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

const orgMiniSchema = new SimpleSchema({
  oid: {
    type: Object,
    optional: false,
    blackbox: true,
    label: "Org ObjectID"
  },
  oname: {
    type: String,
    optional: true,
    label: "Org name"
  },
  oslug: {
    type: String,
    optional: true,
    label: "Org slug"
  }
})

const OIDCVPRequestsSchema = new SimpleSchema({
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
  verifier: {
    type: orgMiniSchema,
    optional: false
  },
  state: {
    type: String,
    optional: false
  },
  status: {
    type: String,
    optional: false,
    defaultValue: "pending",
    allowedValues: ["pending", "verified", "expired", "error"]
  },
  QRCode: {
    type: String,
    optional: true
  },
  url: {
    type: String,
    optional: true
  },
  statusUri: {
    type: String,
    optional: true
  },
  callbackUrl: {
    type: String,
    optional: true
  },
  payload: {
    type: Object,
    optional: true,
    blackbox: true
  },
  vc: {
    type: Object,
    optional: true,
    blackbox: true
  },
  vpToken: {
    type: String,
    optional: true,
    blackbox: true
  },
  presentationSubmission: {
    type: Object,
    optional: true,
    blackbox: true
  },
  policyResults: {
    type: Object,
    optional: true,
    blackbox: true
  },
  createdBy: {
    type: userMiniSchema,
    optional: false
  }
})

OIDCVPRequests.attachSchema(OIDCVPRequestsSchema)

if (Meteor.isServer) {
  // Collection2 already does schema checking
  // Add custom permission rules if needed

  OIDCVPRequests.allow({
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
