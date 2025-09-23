const checkIssuingAccess = function(organization, neededRole) {
  if (!organization) return false
  let accessGranted = false

  const organizationCursor = Organizations.findOne({
    slug: organization
  })

  if (!organizationCursor?.slug) return false

  // En realidade bastaría con proñer o mínimo rol necesario
  // Logo en cada ruta se pode restrinxir con self.neededRole = "roleName"
  let allowedRoles = ["team_member"]
  const scope = "organization-" + organizationCursor._id._str

  if (neededRole) allowedRoles = [neededRole]

  // Check 1: Comprobar que o usuario ten concedido un accesso explícito
  if (Roles.userIsInRole(Meteor.userId(), allowedRoles, scope)) {
    accessGranted = true
  }

  if (accessGranted) {
    return {
      organization: organizationCursor
    }
  }
  return false
}

export {checkIssuingAccess}
