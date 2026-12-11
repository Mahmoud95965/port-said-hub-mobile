// Profile header: avatar circle (first letter of `avatarLabel` or of
// the name), name, optional email, and an edit button only when `onEdit`
// is provided.

import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Pencil } from 'lucide-react-native';
import { colors, fonts, spacing } from '@/lib/theme';

interface Props {
  name: string;
  email?: string;
  avatarLabel?: string;
  onEdit?: () => void;
}

export function ProfileHeader({ name, email, avatarLabel, onEdit }: Props) {
  const initial = (avatarLabel ?? name).trim().charAt(0) || '؟';

  return (
    <View style={styles.wrap}>
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>{initial}</Text>
      </View>
      <View style={styles.texts}>
        <Text style={styles.name} numberOfLines={1}>
          {name}
        </Text>
        {email ? (
          <Text style={styles.email} numberOfLines={1}>
            {email}
          </Text>
        ) : null}
      </View>
      {onEdit ? (
        <Pressable
          onPress={onEdit}
          hitSlop={8}
          style={({ pressed }) => [styles.editButton, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel="تعديل الملف الشخصي">
          <Pencil size={18} color={colors.primaryDeep} />
          <Text style={styles.editText}>تعديل</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
  avatarText: { fontSize: 26, fontFamily: fonts.extraBold, color: colors.white },
  texts: { flex: 1 },
  name: { fontSize: 18, fontFamily: fonts.extraBold, color: colors.text },
  email: { fontSize: 13, fontFamily: fonts.regular, color: colors.textSecondary, marginTop: 2 },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
    paddingHorizontal: spacing.lg,
    borderRadius: 22,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  editText: { fontSize: 14, fontFamily: fonts.bold, color: colors.primaryDeep },
  pressed: { opacity: 0.7 },
});
