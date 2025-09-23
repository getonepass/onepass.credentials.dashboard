import SimpleSchema from "simpl-schema"
SimpleSchema.extendOptions(["autoform", "index", "unique", "denyInsert", "denyUpdate"])

PresentationDefinitions = new Mongo.Collection("presentation_definitions", {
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

const PresentationDefinitionsSchema = new SimpleSchema({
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
  createdBy: {
    type: userMiniSchema,
    optional: true
  },
  name: {
    type: String,
    optional: false,
    label: "Presentation name"
  },
  type: {
    type: String,
    optional: false,
    label: "Ecosystem",
    defaultValue: "EBSI",
    autoform: {
      type: "select",
      options() {
        return [
          {
            label: "EBSI",
            value: "EBSI"
          },
          {
            label: "Other",
            value: "other"
          }
        ]
      }
    }
  },
  profile: {
    type: String,
    optional: true,
    label: "Associated Verifier profile",
    autoform: {
      type: "select",
      options() {
        const ownerOrg = Organizations.findOne({ slug: getContext() })
        let profiles = []
        if (ownerOrg?.services?.credentials_dashboard?.profiles) {
          for (const profile of ownerOrg?.services?.credentials_dashboard?.profiles) {
            profiles.push({
              label: profile.name,
              value: profile.slug
            })
          }
        }
        return profiles
      }
    }
  },
  owner: {
    type: orgMiniSchema,
    optional: false
  },
  active: {
    type: Boolean,
    optional: false,
    defaultValue: true,
  },
  definitionJSON: {
    type: String,
    optional: false,
    label: "Definition JSON",
    autoform: {
      type: "code"
    }
  },
  callback_endpoint: {
    type: String,
    //regEx: RegEx.Url,
    optional: false,
    label: "Callback endpoint (URL to call with a POST request with the verification result)"
  }
})

PresentationDefinitions.attachSchema(PresentationDefinitionsSchema)

if (Meteor.isServer) {
  // Collection2 already does schema checking
  // Add custom permission rules if needed

  PresentationDefinitions.allow({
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
