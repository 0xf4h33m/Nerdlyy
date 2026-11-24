/** Canonical brand and NOVA files are imported from the shared asset library. */
import logo from '../../../../assets/branding/nerdlyy/logos/primary/nerdlyy-logo-primary.png';
import nova from '../../../../assets/branding/nerdlyy/nova_posture.jpeg';
import favicon from '../../../../assets/branding/nerdlyy/icons/favicon/nerdlyy-favicon.png';
import novaModel from '../../../../assets/3d/characters/nova/all/baked/nova_character_baked_atlas.glb';
import roomModel from '../../../../assets/3d/room/room.glb';
import roomPoster from '../../../../assets/3d/room/renders_v2/qa_hero_960.png';
import avatarPlaceholder from '../../../../assets/icons/ui/nerdlyy-icon-avatar-placeholder.svg';
import profileIllustration from '../../../../assets/illustrations/onboarding/nerdlyy-illustration-step-profile.svg';
import welcomeHalo from '../../../../assets/animations/svg/nerdlyy-anim-expanding-halo-svg.svg';
import welcomeSparkle from '../../../../assets/animations/svg/nerdlyy-anim-floating-sparkle-svg.svg';
import welcomeBackdrop from '../../../../assets/backgrounds/gradients/nerdlyy-bg-dual-tone-soft.svg';

export const brandAssets = {
  logo: { src: logo.src, width: logo.width, height: logo.height, alt: 'Nerdlyy' },
  nova: {
    src: nova.src,
    width: nova.width,
    height: nova.height,
    alt: 'NOVA, the Nerdlyy robotic teacher, standing with arms open',
  },
  favicon: { src: favicon.src },
} as const;

export const profileAssets = {
  avatarPlaceholder: {
    src: avatarPlaceholder.src,
    alt: 'Default learner avatar',
  },
  profileIllustration: {
    src: profileIllustration.src,
    width: 480,
    height: 360,
    alt: 'A profile card with a star badge and the words “Set up your profile”',
  },
} as const;

export const welcomeAssets = {
  halo: { src: welcomeHalo.src, width: 300, height: 300 },
  sparkle: { src: welcomeSparkle.src, width: 300, height: 300 },
  backdrop: { src: welcomeBackdrop.src, width: 1600, height: 900 },
} as const;

export const studioAssets = {
  novaModel: novaModel as string,
  novaRoomModel: '/generated/nova-room.glb',
  roomModel: roomModel as string,
  roomPoster: roomPoster.src,
} as const;
