import type { DashboardLanguage } from '../../shell/dashboard-shell.types'

export type RequestStatus = 'pending' | 'approved' | 'rejected'

export interface AccessCopy {
  locale: string
  title: string
  intro: string
  disabled: string
  notConnected: string
  product: string
  statusLabel: string
  all: string
  status: Record<RequestStatus, string>
  colPerson: string
  colMessage: string
  colDate: string
  colStatus: string
  colDecision: string
  colActions: string
  approve: string
  reject: string
  empty: string
  loading: string
  error: string
  refresh: string
  history: string
  invitationsTitle: string
  invitationState: Record<string, string>
  inviteTitle: string
  inviteHelp: string
  emailLabel: string
  languageLabel: string
  invite: string
  inviting: string
  invited: string
  inviteFailed: string
  mailNotSent: string
  confirmApproveTitle: string
  confirmApproveSummary: (email: string) => string
  confirmApproveConsequence: string
  confirmRejectTitle: string
  confirmRejectSummary: (email: string) => string
  confirmRejectConsequence: string
  cancel: string
  decided: (status: string) => string
  actionFailed: string
  admissionModel: string
  categoryLabel: Record<'access' | 'collaboration', string>
  nexusOrgNote: string
}

export const accessCopy: Record<DashboardLanguage, AccessCopy> = {
  es: {
    locale: 'es-ES',
    title: 'Accesos',
    intro: 'Solicitudes de acceso a los productos. Cada producto conserva su propio modelo de admisión: aquí solo se consulta, se aprueba o se rechaza.',
    disabled: 'La gestión de accesos no está habilitada en este entorno.',
    notConnected: 'Este producto aún no está conectado a la consola.',
    product: 'Producto',
    statusLabel: 'Estado',
    all: 'Historial',
    status: { pending: 'Pendientes', approved: 'Aprobadas', rejected: 'Rechazadas' },
    colPerson: 'Persona',
    colMessage: 'Mensaje',
    colDate: 'Solicitud',
    colStatus: 'Estado',
    colDecision: 'Decisión',
    colActions: 'Acciones',
    approve: 'Aprobar',
    reject: 'Rechazar',
    empty: 'No hay solicitudes en este estado.',
    loading: 'Cargando solicitudes…',
    error: 'No se pudieron leer las solicitudes del producto.',
    refresh: 'Actualizar',
    history: 'Historial',
    invitationsTitle: 'Invitaciones del producto',
    invitationState: { pending: 'Enviada', active: 'Activada', revoked: 'Revocada' },
    inviteTitle: 'Invitación directa',
    inviteHelp: 'Invita a una persona sin solicitud previa: recibirá el correo de activación del producto.',
    emailLabel: 'Correo electrónico',
    languageLabel: 'Idioma del correo',
    invite: 'Enviar invitación',
    inviting: 'Enviando…',
    invited: 'Invitación enviada.',
    inviteFailed: 'No se pudo enviar la invitación.',
    mailNotSent: 'La invitación se creó, pero el correo no se pudo enviar.',
    confirmApproveTitle: 'Aprobar solicitud',
    confirmApproveSummary: (email) => `Se aprobará el acceso de ${email}.`,
    confirmApproveConsequence: 'La persona recibirá por correo un enlace de activación de un solo uso.',
    confirmRejectTitle: 'Rechazar solicitud',
    confirmRejectSummary: (email) => `Se rechazará la solicitud de ${email}.`,
    confirmRejectConsequence: 'La persona recibirá un aviso por correo. No se crea ninguna invitación.',
    cancel: 'Cancelar',
    decided: (status) => `Solicitud ${status}.`,
    actionFailed: 'No se pudo completar la operación.',
    admissionModel: 'Modelo de admisión',
    categoryLabel: { access: 'Acceso', collaboration: 'Colaboración' },
    nexusOrgNote: 'Las membresías de organización y el pipeline comercial (leads) siguen gestionándose directamente en Nexus.',
  },
  en: {
    locale: 'en-GB',
    title: 'Access',
    intro: 'Access requests for the products. Each product keeps its own admission model: here you only review, approve or reject.',
    disabled: 'Access management is not enabled in this environment.',
    notConnected: 'This product is not connected to the console yet.',
    product: 'Product',
    statusLabel: 'Status',
    all: 'History',
    status: { pending: 'Pending', approved: 'Approved', rejected: 'Rejected' },
    colPerson: 'Person',
    colMessage: 'Message',
    colDate: 'Requested',
    colStatus: 'Status',
    colDecision: 'Decision',
    colActions: 'Actions',
    approve: 'Approve',
    reject: 'Reject',
    empty: 'No requests in this state.',
    loading: 'Loading requests…',
    error: 'The product requests could not be read.',
    refresh: 'Refresh',
    history: 'History',
    invitationsTitle: 'Product invitations',
    invitationState: { pending: 'Sent', active: 'Activated', revoked: 'Revoked' },
    inviteTitle: 'Direct invitation',
    inviteHelp: 'Invite someone without a prior request: they receive the product’s activation e-mail.',
    emailLabel: 'E-mail address',
    languageLabel: 'E-mail language',
    invite: 'Send invitation',
    inviting: 'Sending…',
    invited: 'Invitation sent.',
    inviteFailed: 'The invitation could not be sent.',
    mailNotSent: 'The invitation was created, but the e-mail could not be sent.',
    confirmApproveTitle: 'Approve request',
    confirmApproveSummary: (email) => `Access for ${email} will be approved.`,
    confirmApproveConsequence: 'The person receives a single-use activation link by e-mail.',
    confirmRejectTitle: 'Reject request',
    confirmRejectSummary: (email) => `The request from ${email} will be rejected.`,
    confirmRejectConsequence: 'The person is notified by e-mail. No invitation is created.',
    cancel: 'Cancel',
    decided: (status) => `Request ${status}.`,
    actionFailed: 'The operation could not be completed.',
    admissionModel: 'Admission model',
    categoryLabel: { access: 'Access', collaboration: 'Collaboration' },
    nexusOrgNote: 'Organization memberships and commercial leads remain managed directly in Nexus.',
  },
  de: {
    locale: 'de-DE',
    title: 'Zugänge',
    intro: 'Zugangsanfragen für die Produkte. Jedes Produkt behält sein eigenes Zulassungsmodell: Hier wird nur geprüft, freigegeben oder abgelehnt.',
    disabled: 'Die Zugangsverwaltung ist in dieser Umgebung nicht aktiviert.',
    notConnected: 'Dieses Produkt ist noch nicht mit der Konsole verbunden.',
    product: 'Produkt',
    statusLabel: 'Status',
    all: 'Verlauf',
    status: { pending: 'Offen', approved: 'Freigegeben', rejected: 'Abgelehnt' },
    colPerson: 'Person',
    colMessage: 'Nachricht',
    colDate: 'Anfrage',
    colStatus: 'Status',
    colDecision: 'Entscheidung',
    colActions: 'Aktionen',
    approve: 'Freigeben',
    reject: 'Ablehnen',
    empty: 'Keine Anfragen in diesem Status.',
    loading: 'Anfragen werden geladen…',
    error: 'Die Anfragen des Produkts konnten nicht gelesen werden.',
    refresh: 'Aktualisieren',
    history: 'Verlauf',
    invitationsTitle: 'Einladungen des Produkts',
    invitationState: { pending: 'Gesendet', active: 'Aktiviert', revoked: 'Widerrufen' },
    inviteTitle: 'Direkteinladung',
    inviteHelp: 'Laden Sie jemanden ohne vorherige Anfrage ein: Die Person erhält die Aktivierungs-E-Mail des Produkts.',
    emailLabel: 'E-Mail-Adresse',
    languageLabel: 'Sprache der E-Mail',
    invite: 'Einladung senden',
    inviting: 'Wird gesendet…',
    invited: 'Einladung gesendet.',
    inviteFailed: 'Die Einladung konnte nicht gesendet werden.',
    mailNotSent: 'Die Einladung wurde erstellt, die E-Mail konnte aber nicht gesendet werden.',
    confirmApproveTitle: 'Anfrage freigeben',
    confirmApproveSummary: (email) => `Der Zugang für ${email} wird freigegeben.`,
    confirmApproveConsequence: 'Die Person erhält per E-Mail einen einmaligen Aktivierungslink.',
    confirmRejectTitle: 'Anfrage ablehnen',
    confirmRejectSummary: (email) => `Die Anfrage von ${email} wird abgelehnt.`,
    confirmRejectConsequence: 'Die Person wird per E-Mail benachrichtigt. Es wird keine Einladung erstellt.',
    cancel: 'Abbrechen',
    decided: (status) => `Anfrage ${status}.`,
    actionFailed: 'Der Vorgang konnte nicht abgeschlossen werden.',
    admissionModel: 'Zulassungsmodell',
    categoryLabel: { access: 'Zugang', collaboration: 'Zusammenarbeit' },
    nexusOrgNote: 'Organisationsmitgliedschaften und kommerzielle Leads werden weiterhin direkt in Nexus verwaltet.',
  },
}
