(() => {
  'use strict';
  const params = new URLSearchParams(location.search);
  if (params.get('market') !== 'gb') return;

  // Only this allowlisted campaign can add Apple attribution to the UK links.
  const trackCampaign = params.get('campaign') === 'wolse_uk_meta_20261129';
  const campaignUrl = 'https://apps.apple.com/gb/app/seoul-rent-escape/id6832831433?pt=129480884&ct=wolse_uk_meta_20261129&mt=8';

  document.querySelectorAll('.stores').forEach(group => {
    const uk = group.querySelector('[data-store-cta$="_gb"]');
    const us = group.querySelector('[data-store-cta$="_us"]');
    if (!uk || !us) return;
    uk.classList.remove('secondary');
    us.classList.add('secondary');
    group.insertBefore(uk, us);
    if (trackCampaign) uk.href = campaignUrl;
  });
})();
