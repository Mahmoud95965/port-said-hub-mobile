// Account — sign-in / sign-up with the SAME account as the website
// (POST /api/auth/login and /api/auth/register). No separate app
// account: the name, email and phone live in the website's `users`
// table, which is also what offer claims are recorded against.

import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { colors, radius, shadows } from '@/lib/theme';
import { isAdminEmail } from '@/lib/admin';
import {
  useAuth,
  validateStrongPassword,
  type Gender,
  type UserType,
} from '@/lib/auth';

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

export default function AccountScreen() {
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

  const handleGoogle = async () => {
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
        <ActivityIndicator size="large" color={colors.gold} />
      </View>
    );
  }

  if (user) {
    // Round-4 redesign: compact header + white profile card overlapping
    // its bottom edge (the Talabat/Careem pattern) + a 2x2 info grid.
    // The type is mapped through USER_TYPES so it never prints the raw
    // English value ("النوع: student"). Points stay: their removal is
    // a postponed decision, not this round's.
    const typeLabel = user.type
      ? (USER_TYPES.find((t) => t.value === user.type)?.label ?? user.type)
      : null;
    const infoCells: { label: string; value: string }[] = [];
    if (user.phone) infoCells.push({ label: 'الهاتف', value: user.phone });
    if (typeLabel) infoCells.push({ label: 'النوع', value: typeLabel });
    if (user.gov) infoCells.push({ label: 'المحافظة', value: user.gov });
    if (typeof user.points === 'number') {
      infoCells.push({ label: 'النقاط', value: String(user.points) });
    }
    const appVersion = Constants.expoConfig?.version ?? '';
    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.profileContent}>
        <LinearGradient
          colors={[colors.navyDeep, colors.navy]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.profileHeader}>
          <View style={styles.avatarRing}>
            <FontAwesome5 name="user" size={30} color={colors.white} solid />
          </View>
          <Text style={styles.userNameWhite}>{user.name}</Text>
          {user.email ? <Text style={styles.userEmailWhite}>{user.email}</Text> : null}
        </LinearGradient>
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

          <Text style={styles.linksTitle}>الإعدادات</Text>
          <View style={styles.linksSection}>
            <Pressable style={styles.linkRow} onPress={() => router.push('/feedback')}>
              <View style={[styles.linkIconCircle, { backgroundColor: colors.teal + '1A' }]}>
                <FontAwesome5 name="comment-dots" size={15} color={colors.teal} solid />
              </View>
              <Text style={styles.linkText}>شكاوى واقتراحات</Text>
              <FontAwesome5 name="chevron-left" size={12} color={colors.muted} solid />
            </Pressable>
            {isAdminEmail(user.email) ? (
              <Pressable style={styles.linkRow} onPress={() => router.push('/admin')}>
                <View style={[styles.linkIconCircle, { backgroundColor: colors.navy + '14' }]}>
                  <FontAwesome5 name="shield-alt" size={15} color={colors.navy} solid />
                </View>
                <Text style={styles.linkText}>لوحة تحكم المسؤول</Text>
                <FontAwesome5 name="chevron-left" size={12} color={colors.muted} solid />
              </Pressable>
            ) : null}
            <Pressable style={styles.linkRow} onPress={() => router.push('/partners')}>
              <View style={[styles.linkIconCircle, { backgroundColor: colors.navy + '14' }]}>
                <FontAwesome5 name="store" size={15} color={colors.navy} solid />
              </View>
              <Text style={styles.linkText}>بوابة التجار</Text>
              <FontAwesome5 name="chevron-left" size={12} color={colors.muted} solid />
            </Pressable>
            <View style={[styles.linkRow, styles.linkRowLast]}>
              <View style={[styles.linkIconCircle, { backgroundColor: colors.goldSoft }]}>
                <FontAwesome5 name="info-circle" size={15} color={colors.navy} solid />
              </View>
              <Text style={styles.linkText}>عن التطبيق</Text>
              <Text style={styles.versionText}>الإصدار {appVersion}</Text>
            </View>
          </View>

          <View style={styles.spacer} />
          <Pressable style={styles.signOutButton} onPress={() => void signOut()}>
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

  const handleSubmit = async () => {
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
          <ActivityIndicator color={colors.ink} />
        ) : (
          <>
            <FontAwesome5 name="google" size={18} color="#DB4437" />
            <Text style={styles.googleButtonText}>تسجيل الدخول بـ Google</Text>
          </>
        )}
      </Pressable>
      {googleNote ? <Text style={styles.googleNoteInline}>{googleNote}</Text> : null}

      <View style={styles.dividerRow}>
        <View style={styles.dividerLine} />
        <Text style={styles.dividerText}>أو بالإيميل</Text>
        <View style={styles.dividerLine} />
      </View>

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
            <FontAwesome5 name="envelope" size={14} color={colors.muted} />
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
              placeholderTextColor={colors.muted}
            />
          </View>
        </>
      ) : (
        <>
          <Text style={styles.label}>الاسم</Text>
          <View style={[styles.fieldWrap, focusedField === 'name' && styles.fieldWrapFocused]}>
            <FontAwesome5 name="user" size={14} color={colors.muted} />
            <TextInput
              style={styles.fieldInput}
              value={name}
              onChangeText={setName}
              onFocus={() => setFocusedField('name')}
              onBlur={() => setFocusedField(null)}
              textAlign="right"
              placeholder="اسمك الكامل"
              placeholderTextColor={colors.muted}
            />
          </View>
          <Text style={styles.label}>البريد الإلكتروني</Text>
          <View style={[styles.fieldWrap, focusedField === 'email' && styles.fieldWrapFocused]}>
            <FontAwesome5 name="envelope" size={14} color={colors.muted} />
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
              placeholderTextColor={colors.muted}
            />
          </View>
          <Text style={styles.label}>رقم الهاتف</Text>
          <View style={[styles.fieldWrap, focusedField === 'phone' && styles.fieldWrapFocused]}>
            <FontAwesome5 name="phone" size={14} color={colors.muted} />
            <TextInput
              style={styles.fieldInput}
              value={phone}
              onChangeText={setPhone}
              onFocus={() => setFocusedField('phone')}
              onBlur={() => setFocusedField(null)}
              keyboardType="phone-pad"
              textAlign="right"
              placeholder="01xxxxxxxxx"
              placeholderTextColor={colors.muted}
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
                <FontAwesome5 name="graduation-cap" size={14} color={colors.muted} />
                <TextInput
                  style={styles.fieldInput}
                  value={institution}
                  onChangeText={setInstitution}
                  onFocus={() => setFocusedField('institution')}
                  onBlur={() => setFocusedField(null)}
                  textAlign="right"
                  placeholder="اسم الكلية أو المعهد"
                  placeholderTextColor={colors.muted}
                />
              </View>
            </>
          ) : null}
          {userType !== 'local' ? (
            <>
              <Text style={styles.label}>المحافظة</Text>
              <View style={[styles.fieldWrap, focusedField === 'governorate' && styles.fieldWrapFocused]}>
                <FontAwesome5 name="map-marker-alt" size={14} color={colors.muted} />
                <TextInput
                  style={styles.fieldInput}
                  value={governorate}
                  onChangeText={setGovernorate}
                  onFocus={() => setFocusedField('governorate')}
                  onBlur={() => setFocusedField(null)}
                  textAlign="right"
                  placeholder="محافظتك"
                  placeholderTextColor={colors.muted}
                />
              </View>
            </>
          ) : null}
        </>
      )}

      <Text style={styles.label}>كلمة المرور</Text>
      <View style={[styles.fieldWrap, focusedField === 'password' && styles.fieldWrapFocused]}>
        <FontAwesome5 name="lock" size={14} color={colors.muted} />
        <TextInput
          style={styles.fieldInput}
          value={password}
          onChangeText={setPassword}
          onFocus={() => setFocusedField('password')}
          onBlur={() => setFocusedField(null)}
          secureTextEntry
          textAlign="right"
          placeholder={mode === 'register' ? '12 حرف على الأقل (كبير + صغير + رقم + رمز)' : 'كلمة المرور'}
          placeholderTextColor={colors.muted}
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
          <ActivityIndicator color={colors.white} />
        ) : (
          <Text style={styles.submitText}>{mode === 'login' ? 'تسجيل الدخول' : 'إنشاء الحساب'}</Text>
        )}
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.paper },
  content: { padding: 20, gap: 10 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.paper },
  title: { fontSize: 22, fontWeight: '900', color: colors.ink, textAlign: 'right' },
  subtitle: { fontSize: 14, color: colors.muted, lineHeight: 22, textAlign: 'right' },
  googleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 14,
    paddingVertical: 13,
    marginTop: 12,
  },
  googleButtonText: { fontSize: 15, fontWeight: '800', color: colors.ink },
  googleNoteInline: {
    fontSize: 13,
    color: colors.tealDark,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 10,
  },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14 },
  dividerLine: { flex: 1, height: 1, backgroundColor: colors.line },
  dividerText: { fontSize: 12, fontWeight: '800', color: colors.muted },
  modeSwitch: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 12,
    padding: 4,
    marginTop: 6,
  },
  modeButton: { flex: 1, borderRadius: 9, paddingVertical: 10, alignItems: 'center' },
  modeButtonActive: { backgroundColor: colors.navy },
  modeText: { fontSize: 15, fontWeight: '800', color: colors.muted },
  modeTextActive: { color: colors.white },
  label: { fontSize: 14, fontWeight: '800', color: colors.ink, textAlign: 'right', marginTop: 6 },
  fieldWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.small,
    paddingHorizontal: 14,
    paddingVertical: 4,
  },
  fieldWrapFocused: { borderColor: colors.gold, borderWidth: 2 },
  fieldInput: { flex: 1, paddingVertical: 10, fontSize: 15, color: colors.ink },
  sectionLabel: { fontSize: 15, fontWeight: '800', color: colors.ink, textAlign: 'right', marginTop: 10 },
  chips: { flexDirection: 'row', gap: 8 },
  chip: {
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 9,
  },
  chipActive: { backgroundColor: colors.navy, borderColor: colors.navy },
  chipText: { fontSize: 14, fontWeight: '800', color: colors.ink },
  chipTextActive: { color: colors.white },
  errorBox: {
    backgroundColor: colors.dangerSoft,
    borderWidth: 1,
    borderColor: colors.danger,
    borderRadius: radius.small,
    padding: 12,
    marginTop: 4,
  },
  error: { color: colors.danger, fontSize: 14, textAlign: 'center', lineHeight: 22 },
  submitButton: {
    backgroundColor: colors.teal,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonDisabled: { opacity: 0.6 },
  submitText: { color: colors.white, fontSize: 16, fontWeight: '800' },
  profileContent: { flexGrow: 1, paddingBottom: 20 },
  profileHeader: {
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    padding: 20,
    paddingBottom: 48,
    alignItems: 'center',
  },
  avatarRing: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 3,
    borderColor: colors.gold,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  userNameWhite: { fontSize: 20, fontWeight: '900', color: colors.white, textAlign: 'center', marginTop: 10 },
  userEmailWhite: { fontSize: 13, color: 'rgba(255,255,255,0.85)', textAlign: 'center', marginTop: 4 },
  profileBody: { flex: 1, paddingHorizontal: 16 },
  profileCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.card,
    marginTop: -28,
    padding: 16,
    ...shadows.card,
  },
  infoGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 14 },
  infoCell: { width: '48%' },
  infoLabel: { fontSize: 12, color: colors.muted, textAlign: 'right', marginBottom: 2 },
  infoValue: { fontSize: 15, fontWeight: '800', color: colors.ink, textAlign: 'right' },
  note: { fontSize: 14, color: colors.ink, textAlign: 'center', lineHeight: 22, marginTop: 14 },
  linksTitle: { fontSize: 15, fontWeight: '900', color: colors.ink, textAlign: 'right', marginTop: 18, marginBottom: 8 },
  linksSection: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 14,
    overflow: 'hidden',
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  linkRowLast: { borderBottomWidth: 0 },
  linkIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkText: { flex: 1, fontSize: 15, fontWeight: '800', color: colors.ink, textAlign: 'right' },
  versionText: { fontSize: 12, fontWeight: '800', color: colors.muted },
  spacer: { flex: 1, minHeight: 16 },
  signOutButton: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.danger,
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 16,
  },
  signOutText: { color: colors.danger, fontSize: 15, fontWeight: '800' },
});
