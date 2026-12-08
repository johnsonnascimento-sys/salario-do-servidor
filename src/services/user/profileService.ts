import { supabase } from '../../lib/supabase';
import { UserProfile } from '../../types/user';

export const getMyProfile = async (): Promise<UserProfile | null> => {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError) {
    throw new Error(userError.message);
  }

  if (!user) return null;

  const { data, error } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  if (data) {
    return data as UserProfile;
  }

  const { error: ensureError } = await supabase.rpc('ensure_my_profile');
  if (ensureError) {
    return null;
  }

  const { data: createdProfile, error: reloadError } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle();

  if (reloadError) {
    throw new Error(reloadError.message);
  }

  return (createdProfile as UserProfile | null) ?? null;
};
