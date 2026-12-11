// White pill search input for the redesigned Home / Explore screens.
// RTL-safe (textAlign right); the Search icon sits at the visual start.

import { StyleSheet, TextInput, View } from 'react-native';
import { Search } from 'lucide-react-native';
import { colors, fonts, radii, shadows, spacing } from '@/lib/theme';

interface Props {
  value: string;
  onChangeText: (text: string) => void;
  onSubmit?: () => void;
  placeholder?: string;
  autoFocus?: boolean;
}

export function SearchBar({ value, onChangeText, onSubmit, placeholder, autoFocus }: Props) {
  return (
    <View style={styles.wrap}>
      <Search size={20} color={colors.textSecondary} />
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        onSubmitEditing={onSubmit}
        returnKeyType="search"
        placeholder={placeholder ?? 'دوّر على مكان، مطعم، كافيه…'}
        placeholderTextColor={colors.textSecondary}
        autoFocus={autoFocus}
        textAlign="right"
        accessibilityLabel={placeholder ?? 'بحث'}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 48,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  input: {
    flex: 1,
    fontSize: 15,
    fontFamily: fonts.regular,
    color: colors.text,
    paddingVertical: spacing.md,
  },
});
