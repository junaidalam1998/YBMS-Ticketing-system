import { supabase } from '../supabaseClient';

function buildUniquePhotoPath(file) {
  const extFromName = file?.name?.split('.').pop()?.toLowerCase() || '';
  const extFromType = file?.type?.split('/').pop()?.toLowerCase() || 'jpg';
  const ext = (extFromName || extFromType).replace(/[^a-z0-9]/g, '') || 'jpg';
  const randomPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  return `tickets/${Date.now()}-${randomPart}.${ext}`;
}

async function uploadIncidentPhoto(photoFile) {
  if (!photoFile) return null;

  const filePath = buildUniquePhotoPath(photoFile);
  const { error: uploadError } = await supabase.storage
    .from('incident-photos')
    .upload(filePath, photoFile, {
      contentType: photoFile.type || undefined,
      upsert: false,
    });

  if (uploadError) {
    throw new Error(uploadError.message || 'Could not upload photo proof.');
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from('incident-photos').getPublicUrl(filePath);

  return publicUrl || null;
}

export async function createIncident({
  orgId,
  sites,
  siteId,
  siteName,
  unitZone,
  title,
  severity,
  description,
  photoFile,
  reporterLabel,
}) {
  if (!orgId) {
    throw new Error('Your staff profile is missing a company assignment.');
  }

  const selectedSite = sites.find((site) => site.id === siteId);
  const trimmedSiteName = selectedSite?.name || siteName.trim();
  if (!trimmedSiteName) {
    throw new Error('Please choose a site or enter a new site name.');
  }

  const photoUrl = await uploadIncidentPhoto(photoFile);

  let resolvedSiteId = selectedSite?.id || null;
  if (!resolvedSiteId) {
    const { data: createdSite, error: siteError } = await supabase
      .from('sites')
      .insert([{ name: trimmedSiteName, org_id: orgId }])
      .select('id, name')
      .single();
    if (siteError) {
      throw new Error(siteError.message || 'Could not save the site.');
    }
    resolvedSiteId = createdSite.id;
  }

  const { error: insertError } = await supabase.from('tickets').insert([
    {
      site_id: resolvedSiteId,
      site_name: trimmedSiteName,
      org_id: orgId,
      unit_zone: unitZone.trim(),
      title: title.trim(),
      severity,
      description: description.trim(),
      photo_url: photoUrl,
      status: 'Open',
      created_by: reporterLabel,
    },
  ]);

  if (insertError) {
    throw new Error(insertError.message || 'Could not create ticket.');
  }
}
