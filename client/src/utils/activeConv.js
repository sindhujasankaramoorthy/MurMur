// Shared module — ChatContext writes the active conv ID here;
// NotificationContext reads it to avoid duplicate alerts.
let _activeConversationId = null;

export const setActiveConvId = (id) => { _activeConversationId = id; };
export const getActiveConvId = ()  => _activeConversationId;
