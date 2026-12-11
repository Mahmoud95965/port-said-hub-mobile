// Account — redesign (redesign-v2). ALL auth behaviour preserved verbatim
// from main @ efa3ca7: sign-in / sign-up with the SAME account as the
// website (POST /api/auth/login and /api/auth/register), Google sign-in
// with the pending-registration pre-fill, validation, sign-out.
// Only the signed-in view and the form styling changed.
//
// Deliberately NOT built here (no backing in the codebase — see report):
// - Favorites section: the app has no favorites store, toggle or screen.
// - Saved-offers section: no saved-offers storage and no claim-history API.
// - Notifications / language / privacy settings rows: no such features or
//   backends exist. The settings list keeps only real rows: feedback,
//   admin panel (admin only), partners portal, about + version.
// - "النقاط" stays exactly as-is (removal is a postponed decision).

import { useState } from 'react';
import type { JSX } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { ChevronLeft, Info, LogOut, MessageSquare, ShieldCheck, Store } from 'lucide-react-native';
import { colors, fonts, radii, spacing } from '@/lib/theme';
import { isAdminEmail } from '@/lib/admin';
import {
  useAuth,
  validateStrongPassword,
  type Gender,
  type UserType,
} from '@/lib/auth';
import { ProfileHeader } from '@/components/ProfileHeader';
import { SectionHeader } from '@/components/SectionHeader';

type Mode = 'login' | 'register';

const USER_TYPES: { value: UserType; label: string }[] = [
  { value: 'student', label: 'طالب' },
  { value: 'visitor', label: 'زائر' },
  { value: 'local', label: 'من بورسعيد' },
];

const GENDERS: { value: Gender; label: string }[] = [
  { value: 'male', label: 'ذكر' },
  { value: 'female', label: 'أنثى' },
];

export default function AccountScreen(): JSX.Element {
  const {
    user,
    loading,
    signIn,
    signUp,
    signInWithGoogle,
    pendingGoogleRegistration,
    signOut,
  } = useAuth();
  const [mode, setMode] = useState<Mode>('login');
  const [identifier, setIdentifier] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [gender, setGender] = useState<Gender>('male');
  const [userType, setUserType] = useState<UserType>('student');
  const [governorate, setGovernorate] = useState('');
  const [institution, setInstitution] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [googleNote, setGoogleNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [focusedField, setFocusedField] = useState<string | null>(null);
  // Last Google identity copied into the register form (see the
  // adjustment below) — guards the one-time pre-fill.
  const [consumedGoogleRegistration, setConsumedGoogleRegistration] = useState<{
    email: string;
    name: string;
  } | null>(null);

  const handleGoogle = async (): Promise<void> => {
    setError(null);
    setGoogleNote(null);
    setGoogleBusy(true);
    const result = await signInWithGoogle();
    setGoogleBusy(false);
    if (result.ok) return; // signed in — the user view renders now
    if (result.cancelled) return; // user closed the browser — stay put
    // Google email has no website account yet: the completion stored the
    // verified identity in pendingGoogleRegistration and the adjustment
    // below pre-fills the register form with it (same as the website's
    // Google signup form) — nothing more to do here.
    if (result.needsRegistration) return;
    setError(result.message ?? 'تعذر تسجيل الدخول بـ Google.');
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (user) {
    // The type is mapped through USER_TYPES so it never prints the raw
    // English value ("النوع: student"). Points stay: their removal is
    // a postponed decision, not this round's. Cells render only when
    // the account actually has the value — no invented info.
    const typeLabel: string | null = user.type
      ? (USER_TYPES.find((t) => t.value === user.type)?.label ?? user.type)
      : null;
    const infoCells: { label: string; value: string }[] = [];
    if (user.phone) infoCells.push({ label: 'الهاتف', value: user.phone });
    if (typeLabel) infoCells.push({ label: 'النوع', value: typeLabel });
    if (user.gov) infoCells.push({ label: 'المحافظة', value: user.gov });
    if (typeof user.points === 'number') {
      infoCells.push({ label: 'النقاط', value: String(user.points) });
    }
    const appVersion: string = Constants.expoConfig?.version ?? '1.1.5';
    const avatarLabel: string = user.name.trim().charAt(0) || '؟';
    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.profileContent}>
        <ProfileHeader name={user.name} email={user.email ?? undefined} avatarLabel={avatarLabel} />
        <View style={styles.profileBody}>
          <View style={styles.profileCard}>
            <View style={styles.infoGrid}>
              {infoCells.map((cell) => (
                <View key={cell.label} style={styles.infoCell}>
                  <Text style={styles.infoLabel}>{cell.label}</Text>
                  <Text style={styles.infoValue} numberOfLines={1}>
                    {cell.value}
                  </Text>
                </View>
              ))}
            </View>
          </View>
          <Text style={styles.note}>
            ده نفس حسابك على موقع بورسعيد هب — المطالبات بالعروض بتتسجل باسمه.
          </Text>

          <SectionHeader title="الإعدادات" />
          <View style={styles.linksSection}>
            <Pressable style={styles.linkRow} onPress={() => router.push('/feedback')}>
              <View style={[styles.linkIconCircle, { backgroundColor: '#DBEAFE' }]}>
                <MessageSquare size={15} color={colors.primary} />
              </View>
              <Text style={styles.linkText}>شكاوى واقتراحات</Text>
              <ChevronLeft size={14} color={colors.textSecondary} />
            </Pressable>
            {isAdminEmail(user.email) ? (
              <Pressable style={styles.linkRow} onPress={() => router.push('/admin')}>
                <View style={[styles.linkIconCircle, { backgroundColor: '#DBEAFE' }]}>
                  <ShieldCheck size={15} color={colors.primary} />
                </View>
                <Text style={styles.linkText}>لوحة تحكم المسؤول</Text>
                <ChevronLeft size={14} color={colors.textSecondary} />
              </Pressable>
            ) : null}
            <Pressable style={styles.linkRow} onPress={() => router.push('/partners')}>
              <View style={[styles.linkIconCircle, { backgroundColor: '#DBEAFE' }]}>
                <Store size={15} color={colors.primary} />
              </View>
              <Text style={styles.linkText}>بوابة التجار</Text>
              <ChevronLeft size={14} color={colors.textSecondary} />
            </Pressable>
            <View style={[styles.linkRow, styles.linkRowLast]}>
              <View style={[styles.linkIconCircle, { backgroundColor: '#EFF6FF' }]}>
                <Info size={15} color={colors.primary} />
              </View>
              <Text style={styles.linkText}>عن التطبيق</Text>
              <Text style={styles.versionText}>الإصدار {appVersion}</Text>
            </View>
          </View>

          <View style={styles.spacer} />
          <Pressable style={styles.signOutButton} onPress={() => void signOut()}>
            <LogOut size={16} color={colors.danger} />
            <Text style={styles.signOutText}>تسجيل الخروج</Text>
          </Pressable>
        </View>
      </ScrollView>
    );
  }

  // One-time pre-fill from a Google sign-in that completed through the
  // /auth/callback route (deep link) or the in-app browser flow: the
  // shared completion stored the verified identity in
  // pendingGoogleRegistration. Copying it into the form during render
  // (guarded by the consumed reference) is the React pattern for this —
  // an effect would cascade renders. Each new completion stores a fresh
  // object, so a later Google sign-in pre-fills again.
  if (
    pendingGoogleRegistration &&
    pendingGoogleRegistration !== consumedGoogleRegistration
  ) {
    setConsumedGoogleRegistration(pendingGoogleRegistration);
    if (pendingGoogleRegistration.name) setName(pendingGoogleRegistration.name);
    if (pendingGoogleRegistration.email) setEmail(pendingGoogleRegistration.email);
    setMode('register');
    setGoogleNote(
      'حساب Google ده لسه معملش حساب على بورسعيد هب — كمّل البيانات دي مرة واحدة (رقم الهاتف وكلمة المرور) عشان ننشئ حسابك.',
    );
  }

  const handleSubmit = async (): Promise<void> => {
    setError(null);
    if (mode === 'login') {
      if (!identifier.trim() || !password) {
        setError('برجاء كتابة البريد الإلكتروني أو رقم الهاتف وكلمة المرور.');
        return;
      }
      setSubmitting(true);
      const result = await signIn(identifier, password);
      setSubmitting(false);
      if (!result.ok) setError(result.message ?? 'تعذر تسجيل الدخول.');
      return;
    }
    if (!name.trim() || !email.trim() || !phone.trim()) {
      setError('جميع الحقول الأساسية (الاسم، البريد، الهاتف) مطلوبة.');
      return;
    }
    if (userType === 'student' && !institution.trim()) {
      setError('برجاء كتابة اسم الكلية أو المعهد.');
      return;
    }
    if (userType !== 'local' && !governorate.trim()) {
      setError('برجاء كتابة المحافظة.');
      return;
    }
    const weak = validateStrongPassword(password);
    if (weak) {
      setError(weak);
      return;
    }
    setSubmitting(true);
    const result = await signUp({
      name,
      email,
      phone,
      password,
      gender,
      user_type: userType,
      governorate,
      institution,
    });
    setSubmitting(false);
    if (!result.ok) setError(result.message ?? 'تعذر إنشاء الحساب.');
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>حسابي</Text>
      <Text style={styles.subtitle}>
        سجّل دخولك عشان تطالب بالعروض وتقيّم الأماكن — بنفس حسابك على موقع بورسعيد هب.
      </Text>

      <Pressable
        style={[styles.googleButton, googleBusy && styles.buttonDisabled]}
        onPress={() => void handleGoogle()}
        disabled={googleBusy}>
        {googleBusy ? (
          <ActivityIndicator color={colors.text} />
        ) : (
          <Text style={styles.googleButtonText}>تسجيل الدخول بـ Google</Text>
        )}
      </Pressable>
      {googleNote ? <Text style={styles.googleNoteInline}>{googleNote}</Text> : null}

      <View style={styles.dividerRow}>
        <View style={styles.dividerLine} />
        <Text style={styles.dividerText}>أو بالإيميل</Text>
        <View style={styles.dividerLine} />
      </View>

      <View style={styles.formCard}>
        <Text style={styles.sectionLabel}>بيانات الحساب</Text>
        <View style={styles.modeSwitch}>
          <Pressable
            style={[styles.modeButton, mode === 'login' && styles.modeButtonActive]}
            onPress={() => setMode('login')}>
            <Text style={[styles.modeText, mode === 'login' && styles.modeTextActive]}>دخول</Text>
          </Pressable>
          <Pressable
            style={[styles.modeButton, mode === 'register' && styles.modeButtonActive]}
            onPress={() => setMode('register')}>
            <Text style={[styles.modeText, mode === 'register' && styles.modeTextActive]}>حساب جديد</Text>
          </Pressable>
        </View>

        {mode === 'login' ? (
          <>
            <Text style={styles.label}>البريد الإلكتروني أو رقم الهاتف</Text>
            <View style={[styles.fieldWrap, focusedField === 'identifier' && styles.fieldWrapFocused]}>
              <TextInput
                style={styles.fieldInput}
                value={identifier}
                onChangeText={setIdentifier}
                onFocus={() => setFocusedField('identifier')}
                onBlur={() => setFocusedField(null)}
                autoCapitalize="none"
                keyboardType="email-address"
                textAlign="right"
                placeholder="example@mail.com أو 01xxxxxxxxx"
                placeholderTextColor={colors.textSecondary}
              />
            </View>
          </>
        ) : (
          <>
            <Text style={styles.label}>الاسم</Text>
            <View style={[styles.fieldWrap, focusedField === 'name' && styles.fieldWrapFocused]}>
              <TextInput
                style={styles.fieldInput}
                value={name}
                onChangeText={setName}
                onFocus={() => setFocusedField('name')}
                onBlur={() => setFocusedField(null)}
                textAlign="right"
                placeholder="اسمك الكامل"
                placeholderTextColor={colors.textSecondary}
              />
            </View>
            <Text style={styles.label}>البريد الإلكتروني</Text>
            <View style={[styles.fieldWrap, focusedField === 'email' && styles.fieldWrapFocused]}>
              <TextInput
                style={styles.fieldInput}
                value={email}
                onChangeText={setEmail}
                onFocus={() => setFocusedField('email')}
                onBlur={() => setFocusedField(null)}
                autoCapitalize="none"
                keyboardType="email-address"
                textAlign="right"
                placeholder="example@mail.com"
                placeholderTextColor={colors.textSecondary}
              />
            </View>
            <Text style={styles.label}>رقم الهاتف</Text>
            <View style={[styles.fieldWrap, focusedField === 'phone' && styles.fieldWrapFocused]}>
              <TextInput
                style={styles.fieldInput}
                value={phone}
                onChangeText={setPhone}
                onFocus={() => setFocusedField('phone')}
                onBlur={() => setFocusedField(null)}
                keyboardType="phone-pad"
                textAlign="right"
                placeholder="01xxxxxxxxx"
                placeholderTextColor={colors.textSecondary}
              />
            </View>
            <Text style={styles.label}>النوع</Text>
            <View style={styles.chips}>
              {USER_TYPES.map((t) => (
                <Pressable
                  key={t.value}
                  style={[styles.chip, userType === t.value && styles.chipActive]}
                  onPress={() => setUserType(t.value)}>
                  <Text style={[styles.chipText, userType === t.value && styles.chipTextActive]}>
                    {t.label}
                  </Text>
                </Pressable>
              ))}
            </View>
            <Text style={styles.label}>الجنس</Text>
            <View style={styles.chips}>
              {GENDERS.map((g) => (
                <Pressable
                  key={g.value}
                  style={[styles.chip, gender === g.value && styles.chipActive]}
                  onPress={() => setGender(g.value)}>
                  <Text style={[styles.chipText, gender === g.value && styles.chipTextActive]}>
                    {g.label}
                  </Text>
                </Pressable>
              ))}
            </View>
            {userType === 'student' ? (
              <>
                <Text style={styles.label}>الكلية أو المعهد</Text>
                <View style={[styles.fieldWrap, focusedField === 'institution' && styles.fieldWrapFocused]}>
                  <TextInput
                    style={styles.fieldInput}
                    value={institution}
                    onChangeText={setInstitution}
                    onFocus={() => setFocusedField('institution')}
                    onBlur={() => setFocusedField(null)}
                    textAlign="right"
                    placeholder="اسم الكلية أو المعهد"
                    placeholderTextColor={colors.textSecondary}
                  />
                </View>
              </>
            ) : null}
            {userType !== 'local' ? (
              <>
                <Text style={styles.label}>المحافظة</Text>
                <View style={[styles.fieldWrap, focusedField === 'governorate' && styles.fieldWrapFocused]}>
                  <TextInput
                    style={styles.fieldInput}
                    value={governorate}
                    onChangeText={setGovernorate}
                    onFocus={() => setFocusedField('governorate')}
                    onBlur={() => setFocusedField(null)}
                    textAlign="right"
                    placeholder="محافظتك"
                    placeholderTextColor={colors.textSecondary}
                  />
                </View>
              </>
            ) : null}
          </>
        )}

        <Text style={styles.label}>كلمة المرور</Text>
        <View style={[styles.fieldWrap, focusedField === 'password' && styles.fieldWrapFocused]}>
          <TextInput
            style={styles.fieldInput}
            value={password}
            onChangeText={setPassword}
            onFocus={() => setFocusedField('password')}
            onBlur={() => setFocusedField(null)}
            secureTextEntry
            textAlign="right"
            placeholder={mode === 'register' ? '12 حرف على الأقل (كبير + صغير + رقم + رمز)' : 'كلمة المرور'}
            placeholderTextColor={colors.textSecondary}
          />
        </View>

        {error ? (
          <View style={styles.errorBox}>
            <Text style={styles.error}>{error}</Text>
          </View>
        ) : null}

        <Pressable
          style={[styles.submitButton, submitting && styles.buttonDisabled]}
          onPress={() => void handleSubmit()}
          disabled={submitting}>
          {submitting ? (
            <ActivityIndicator color={colors.surface} />
          ) : (
            <Text style={styles.submitText}>{mode === 'login' ? 'تسجيل الدخول' : 'إنشاء الحساب'}</Text>
          )}
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.xl, gap: 10 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
  title: { fontSize: 24, fontFamily: fonts.extraBold, color: colors.text, textAlign: 'right' },
  subtitle: { fontSize: 14, fontFamily: fonts.regular, color: colors.textSecondary, lineHeight: 22, textAlign: 'right' },
  googleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingVertical: 13,
    marginTop: spacing.md,
  },
  googleButtonText: { fontSize: 15, fontFamily: fonts.bold, color: colors.text },
  googleNoteInline: {
    fontSize: 13,
    fontFamily: fonts.regular,
    color: colors.primaryDeep,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 10,
  },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14 },
  dividerLine: { flex: 1, height: 1, backgroundColor: colors.border },
  dividerText: { fontSize: 12, fontFamily: fonts.bold, color: colors.textSecondary },
  formCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    padding: spacing.lg,
    gap: 10,
    marginTop: spacing.sm,
  },
  modeSwitch: {
    flexDirection: 'row',
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    padding: 4,
    marginTop: 6,
  },
  modeButton: { flex: 1, borderRadius: radii.sm, paddingVertical: 10, alignItems: 'center' },
  modeButtonActive: { backgroundColor: colors.primary },
  modeText: { fontSize: 15, fontFamily: fonts.bold, color: colors.textSecondary },
  modeTextActive: { color: colors.surface },
  label: { fontSize: 14, fontFamily: fonts.bold, color: colors.text, textAlign: 'right', marginTop: 6 },
  fieldWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: 14,
    paddingVertical: 4,
  },
  fieldWrapFocused: { borderColor: colors.primary, borderWidth: 2 },
  fieldInput: { flex: 1, paddingVertical: 10, fontSize: 15, fontFamily: fonts.regular, color: colors.text },
  sectionLabel: { fontSize: 15, fontFamily: fonts.extraBold, color: colors.text, textAlign: 'right', marginTop: 10 },
  chips: { flexDirection: 'row', gap: 8 },
  chip: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    borderRadius: radii.pill,
    paddingHorizontal: 16,
    paddingVertical: 9,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 14, fontFamily: fonts.bold, color: colors.text },
  chipTextActive: { color: colors.surface },
  errorBox: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: colors.danger,
    borderRadius: radii.md,
    padding: spacing.md,
    marginTop: 4,
  },
  error: { color: colors.danger, fontSize: 14, fontFamily: fonts.regular, textAlign: 'center', lineHeight: 22 },
  submitButton: {
    backgroundColor: colors.primary,
    borderRadius: radii.md,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonDisabled: { opacity: 0.6 },
  submitText: { color: colors.surface, fontSize: 16, fontFamily: fonts.bold },
  profileContent: { flexGrow: 1, paddingBottom: spacing.xl },
  profileBody: { flex: 1, paddingHorizontal: spacing.lg, paddingTop: spacing.lg },
  profileCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    padding: spacing.lg,
  },
  infoGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 14 },
  infoCell: { width: '48%' },
  infoLabel: { fontSize: 12, fontFamily: fonts.regular, color: colors.textSecondary, textAlign: 'right', marginBottom: 2 },
  infoValue: { fontSize: 15, fontFamily: fonts.bold, color: colors.text, textAlign: 'right' },
  note: { fontSize: 14, fontFamily: fonts.regular, color: colors.text, textAlign: 'center', lineHeight: 22, marginTop: 14 },
  linksSection: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    overflow: 'hidden',
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: spacing.lg,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  linkRowLast: { borderBottomWidth: 0 },
  linkIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkText: { flex: 1, fontSize: 15, fontFamily: fonts.bold, color: colors.text, textAlign: 'right' },
  versionText: { fontSize: 12, fontFamily: fonts.bold, color: colors.textSecondary },
  spacer: { flex: 1, minHeight: 16 },
  signOutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.danger,
    borderRadius: radii.md,
    paddingVertical: 13,
    marginTop: spacing.lg,
  },
  signOutText: { color: colors.danger, fontSize: 15, fontFamily: fonts.bold },
});
