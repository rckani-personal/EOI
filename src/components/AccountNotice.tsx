import { Check, CircleAlert } from 'lucide-react';

const STATUS: Record<string, string> = {
  'profile-saved': 'Profile saved.',
  'avatar-saved': 'Profile photo updated.',
  'avatar-removed': 'Profile photo removed.',
  'interests-saved': 'Interests saved.',
  'follow-updated': 'Follow list updated.',
  'story-saved': 'Story saved.',
  'story-removed': 'Story removed.',
  'collection-assigned': 'Collection updated.',
  'collection-created': 'Collection created.',
  'collection-updated': 'Collection updated.',
  'collection-deleted': 'Collection deleted.',
  'magazine-created': 'Magazine created.',
  'magazine-saved': 'Magazine saved.',
  'magazine-deleted': 'Magazine deleted.',
  'story-added': 'Story added to the magazine.',
  'order-saved': 'Order saved.',
  'event-updated': 'Event list updated.',
  'event-removed': 'Event removed from your lists.',
  'registration-recorded': 'Registration note saved.',
  'organizer-updated': 'Organizers updated.',
  'venue-updated': 'Venues updated.',
  'locations-saved': 'Preferred locations saved.',
  'newsletter-saved': 'Newsletter preferences saved.',
  'preferences-saved': 'Notification preferences saved.',
  'notification-read': 'Marked as read.',
  'all-read': 'All notifications marked as read.',
  'history-cleared': 'Reading history cleared.',
  'personalization-reset': 'Personalization reset.',
  'settings-saved': 'Settings saved.',
  'password-changed': 'Password updated. Other sessions were signed out.',
  'sessions-revoked': 'Other sessions were signed out.',
  'provider-disconnected': 'Account disconnected.',
  'status-saved': 'Account status updated.',
  'magazine-moderated': 'Magazine unpublished.',
};

const ERRORS: Record<string, string> = {
  invalid_email: 'Enter a valid email address.',
  weak_password: 'Use a password of 8 to 128 characters.',
  invalid_dob: 'Date of birth must be a valid past date.',
  invalid_phone: 'Enter a valid phone number.',
  invalid_timezone: 'Choose a supported time zone.',
  invalid_url: 'The link must start with http:// or https://.',
  invalid_avatar: 'Choose a JPEG, PNG or WebP image that matches its type.',
  invalid_avatar_type: 'Use a JPEG, PNG or WebP image.',
  avatar_too_large: 'The image must be 512 KB or smaller.',
  invalid_story: 'Story not found.',
  invalid_event: 'Event not found.',
  duplicate_collection: 'A collection with this name exists.',
  invalid_name: 'Enter a name.',
  invalid_title: 'Enter a title.',
  invalid_visibility: 'Choose a visibility option.',
  invalid_frequency: 'Choose a frequency.',
  duplicate_item: 'This story is already in the magazine.',
  invalid_follow_kind: 'Unsupported follow type.',
  invalid_locations: 'Locations are not valid.',
  invalid_country: 'Choose a supported country.',
  not_found: 'The item was not found.',
  reauth_required: 'Current password is not correct.',
  last_method: 'Add a password or another login method before disconnecting.',
  confirm_required: 'Type your email address to confirm deletion.',
  rate_limited: 'Too many attempts. Try again later.',
  limit_reached: 'You reached the limit for this list.',
  failed: 'That did not work. Please try again.',
};

export default function AccountNotice({
  status,
  error,
}: {
  status?: string;
  error?: string;
}) {
  const okMessage = status ? STATUS[status] : '';
  const errMessage = error ? ERRORS[error] || ERRORS.failed : '';
  if (!okMessage && !errMessage) return null;
  if (errMessage) {
    return (
      <div className="account-notice error" role="alert">
        <CircleAlert size={15} aria-hidden="true" />
        {errMessage}
      </div>
    );
  }
  return (
    <div className="account-notice" role="status">
      <Check size={15} aria-hidden="true" />
      {okMessage}
    </div>
  );
}
