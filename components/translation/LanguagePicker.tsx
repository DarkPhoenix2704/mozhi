import { useState, useMemo } from 'react';
import { View, FlatList, Pressable, StyleSheet, Modal, TextInput, useColorScheme } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useThemeColor } from '@/hooks/use-theme-color';
import { LANGUAGES, type Language } from '@/constants/languages';

interface LanguagePickerProps {
  visible: boolean;
  onSelect: (code: string) => void;
  onClose: () => void;
  selectedCode: string;
}

export function LanguagePicker({ visible, onSelect, onClose, selectedCode }: LanguagePickerProps) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const bgColor = useThemeColor({}, 'background');
  const textColor = useThemeColor({}, 'text');
  const accentColor = '#007AFF';
  const mutedColor = useThemeColor({ light: '#999', dark: '#666' }, 'text');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    if (!search.trim()) return LANGUAGES;
    const q = search.toLowerCase();
    return LANGUAGES.filter(
      (l) =>
        l.name.toLowerCase().includes(q) ||
        l.nativeName.toLowerCase().includes(q),
    );
  }, [search]);

  const renderItem = ({ item }: { item: Language }) => {
    const isSelected = item.code === selectedCode;
    return (
      <Pressable
        style={[
          styles.item,
          isSelected && {},
        ]}
        onPress={() => {
          onSelect(item.code);
          setSearch('');
          onClose();
        }}
      >
        <View style={styles.itemLeft}>
          <ThemedText style={styles.nativeName}>{item.nativeName}</ThemedText>
          <ThemedText style={[styles.name, { color: mutedColor }]}>{item.name}</ThemedText>
        </View>
        {!item.ttsSupported && (
          <View style={styles.badge}>
            <ThemedText style={styles.badgeText}>Text only</ThemedText>
          </View>
        )}
        {isSelected && (
          <IconSymbol name="checkmark" size={16} color={accentColor} />
        )}
      </Pressable>
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={() => { setSearch(''); onClose(); }}
    >
      <View style={[styles.sheet, { backgroundColor: bgColor }]}>
        <View style={styles.handle} />
        <View style={styles.header}>
          <ThemedText style={styles.headerTitle}>Choose Language</ThemedText>
          <Pressable onPress={() => { setSearch(''); onClose(); }} hitSlop={12}>
            <ThemedText style={[styles.done, { color: accentColor }]}>Done</ThemedText>
          </Pressable>
        </View>
        <View style={[styles.searchWrapper, {
          backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)',
        }]}>
          <IconSymbol name="magnifyingglass" size={16} color={mutedColor} />
          <TextInput
            style={[styles.searchInput, { color: textColor }]}
            placeholder="Search languages..."
            placeholderTextColor={mutedColor}
            value={search}
            onChangeText={setSearch}
            autoCorrect={false}
            clearButtonMode="while-editing"
          />
        </View>
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.code}
          renderItem={renderItem}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <ThemedText style={[styles.emptyText, { color: mutedColor }]}>
                No languages found
              </ThemedText>
            </View>
          }
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  sheet: {
    flex: 1,
  },
  handle: {
    width: 36,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: 'rgba(128,128,128,0.4)',
    alignSelf: 'center',
    marginTop: 8,
    marginBottom: 4,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  done: {
    fontSize: 16,
    fontWeight: '600',
  },
  searchWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginBottom: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    padding: 0,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 20,
    gap: 8,
  },
  itemLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  nativeName: {
    fontSize: 17,
    fontWeight: '600',
  },
  name: {
    fontSize: 14,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingTop: 40,
  },
  emptyText: {
    fontSize: 15,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '400',
    opacity: 0.4,
  },
});
