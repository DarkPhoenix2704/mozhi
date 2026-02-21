import {
  StyleSheet,
  View,
  FlatList,
  Pressable,
  Alert,
  TextInput,
  ScrollView,
} from 'react-native';
import { useState, useCallback, useMemo } from 'react';
import { useFocusEffect, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ContextMenu, Button as SwiftButton, Host } from '@expo/ui/swift-ui';
import { ThemedView } from '@/components/themed-view';
import { ThemedText } from '@/components/themed-text';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { getLanguageByCode } from '@/constants/languages';
import {
  getConversationList,
  deleteConversation,
  clearAllConversations,
  renameConversation,
  type ConversationSummary,
} from '@/services/storage';

type SortOrder = 'newest' | 'oldest';
type DateFilter = 'all' | 'today' | 'week' | 'month';

const DATE_OPTIONS: { key: DateFilter; label: string; width: number }[] = [
  { key: 'all', label: 'All Time', width: 70 },
  { key: 'today', label: 'Today', width: 80 },
  { key: 'week', label: 'This Week', width: 95 },
  { key: 'month', label: 'This Month', width: 95 },
];

const SORT_WIDTHS: Record<SortOrder, number> = {
  newest: 100,
  oldest: 100,
};

// icon(18) + padding(~40) + ~8pt per character
const LANG_BASE_WIDTH = 50;
const LANG_CHAR_WIDTH = 7;
const LANG_DEFAULT_WIDTH = 120; // "Language"

export default function HistoryScreen() {
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest');
  const [dateFilter, setDateFilter] = useState<DateFilter>('all');
  const [langFilter, setLangFilter] = useState('');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const isDark = colorScheme === 'dark';
  const mutedColor = useThemeColor({ light: '#999', dark: '#666' }, 'text');
  const textColor = useThemeColor({ light: '#000', dark: '#fff' }, 'text');
  const tintColor = useThemeColor({ light: '#10B981', dark: '#34D399' }, 'tint');
  const dangerColor = '#EF4444';

  const loadList = useCallback(async () => {
    const list = await getConversationList();
    setConversations(list);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadList();
    }, [loadList]),
  );

  const filteredConversations = useMemo(() => {
    const now = Date.now();
    const DAY = 86_400_000;
    const q = searchQuery.toLowerCase().trim();

    let result = conversations.filter((c) => {
      if (langFilter && c.langA !== langFilter && c.langB !== langFilter) return false;
      if (dateFilter === 'today') {
        if (new Date(c.updatedAt).toDateString() !== new Date().toDateString()) return false;
      } else if (dateFilter === 'week') {
        if (now - c.updatedAt > 7 * DAY) return false;
      } else if (dateFilter === 'month') {
        if (now - c.updatedAt > 30 * DAY) return false;
      }
      if (q) {
        const title = (c.title ?? '').toLowerCase();
        const lastMsg = (c.lastMessage ?? '').toLowerCase();
        const langA = (getLanguageByCode(c.langA)?.name ?? '').toLowerCase();
        const langB = (getLanguageByCode(c.langB)?.name ?? '').toLowerCase();
        if (!title.includes(q) && !lastMsg.includes(q) && !langA.includes(q) && !langB.includes(q)) {
          return false;
        }
      }
      return true;
    });

    if (sortOrder === 'oldest') result = [...result].reverse();
    return result;
  }, [conversations, langFilter, dateFilter, sortOrder, searchQuery]);

  const usedLanguages = useMemo(() => {
    const codes = new Set(conversations.flatMap((c) => [c.langA, c.langB]));
    return [...codes].map((code) => ({ code, name: getLanguageByCode(code)?.name ?? code }));
  }, [conversations]);

  const handleDelete = useCallback(
    (id: string) => {
      Alert.alert('Delete conversation', 'This cannot be undone.', [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await deleteConversation(id);
            loadList();
          },
        },
      ]);
    },
    [loadList],
  );

  const handleClearAll = useCallback(() => {
    if (conversations.length === 0) return;
    Alert.alert('Delete all conversations', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete All',
        style: 'destructive',
        onPress: async () => {
          await clearAllConversations();
          loadList();
        },
      },
    ]);
  }, [conversations.length, loadList]);

  const startRename = useCallback((item: ConversationSummary) => {
    setRenamingId(item.id);
    setRenameText(item.title ?? '');
  }, []);

  const commitRename = useCallback(
    async (id: string) => {
      if (renameText.trim()) {
        await renameConversation(id, renameText.trim());
      }
      setRenamingId(null);
      setRenameText('');
      loadList();
    },
    [renameText, loadList],
  );

  const formatTime = (ts: number) => {
    const now = Date.now();
    const diffMs = now - ts;
    const diffMin = Math.floor(diffMs / 60_000);
    const diffHr = Math.floor(diffMs / 3_600_000);
    const diffDays = Math.floor(diffMs / 86_400_000);

    if (diffMin < 1) return 'Just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    if (diffHr < 24) return `${diffHr}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return new Date(ts).toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  const renderItem = ({ item }: { item: ConversationSummary }) => {
    const langA = getLanguageByCode(item.langA);
    const langB = getLanguageByCode(item.langB);
    const displayTitle = item.title || `${langA?.name ?? item.langA} — ${langB?.name ?? item.langB}`;

    return (
      <Pressable onPress={() => router.push(`/conversation/${item.id}`)}>
        <View style={styles.rowCard}>
          <View style={styles.rowContent}>
            <View style={styles.titleRow}>
              {renamingId === item.id ? (
                <TextInput
                  value={renameText}
                  onChangeText={setRenameText}
                  onBlur={() => commitRename(item.id)}
                  onSubmitEditing={() => commitRename(item.id)}
                  autoFocus
                  returnKeyType="done"
                  style={[styles.renameInput, { color: textColor, borderColor: tintColor, flex: 1 }]}
                />
              ) : (
                <Pressable onLongPress={() => startRename(item)} style={{ flex: 1 }}>
                  <ThemedText style={styles.titleText} numberOfLines={1}>
                    {displayTitle}
                  </ThemedText>
                </Pressable>
              )}
              <Pressable onPress={() => handleDelete(item.id)} style={styles.deleteBtn} hitSlop={8}>
                <IconSymbol name="trash.fill" size={14} color={dangerColor} />
              </Pressable>
            </View>
            <View style={styles.rowMeta}>
              <ThemedText style={[styles.langPair, { color: mutedColor }]}>
                {langA?.name ?? item.langA} — {langB?.name ?? item.langB}
              </ThemedText>
              <ThemedText style={[styles.time, { color: mutedColor }]}>
                {formatTime(item.updatedAt)}
              </ThemedText>
            </View>
          </View>
        </View>
      </Pressable>
    );
  };

  return (
    <ThemedView style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <ThemedText type="title" style={styles.headerTitle}>History</ThemedText>
        {conversations.length > 0 && (
          <Pressable onPress={handleClearAll} hitSlop={8}>
            <ThemedText style={[styles.clearAll, { color: dangerColor }]}>Clear All</ThemedText>
          </Pressable>
        )}
      </View>

      {/* Search bar */}
      {conversations.length > 0 && (
        <View style={[styles.searchWrapper, {
          backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)',
        }]}>
          <IconSymbol name="magnifyingglass" size={16} color={mutedColor} />
          <TextInput
            style={[styles.searchInput, { color: textColor }]}
            placeholder="Search conversations..."
            placeholderTextColor={mutedColor}
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoCorrect={false}
            clearButtonMode="while-editing"
          />
        </View>
      )}

      {/* Native filter menus */}
      {conversations.length > 0 && (
        <View style={styles.filtersArea}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
            {/* Date filter - native ContextMenu */}
            <Host style={[styles.menuHost, { minWidth: DATE_OPTIONS.find((o) => o.key === dateFilter)?.width ?? 160 }]} colorScheme={colorScheme ?? 'light'}>
              <ContextMenu activationMethod="singlePress">
                <ContextMenu.Trigger>
                  <SwiftButton systemImage="calendar" variant="plain" controlSize="small">
                    {DATE_OPTIONS.find((o) => o.key === dateFilter)?.label ?? 'Date'}
                  </SwiftButton>
                </ContextMenu.Trigger>
                <ContextMenu.Items>
                  {DATE_OPTIONS.map((opt) => (
                    <SwiftButton
                      key={opt.key}
                      systemImage={dateFilter === opt.key ? 'checkmark' : undefined}
                      onPress={() => setDateFilter(opt.key)}
                    >
                      {opt.label}
                    </SwiftButton>
                  ))}
                </ContextMenu.Items>
              </ContextMenu>
            </Host>

            {/* Sort - native ContextMenu */}
            <Host style={[styles.menuHost, { minWidth: SORT_WIDTHS[sortOrder] }]} colorScheme={colorScheme ?? 'light'}>
              <ContextMenu activationMethod="singlePress">
                <ContextMenu.Trigger>
                  <SwiftButton systemImage="arrow.up.arrow.down" variant="plain" controlSize="small">
                    {sortOrder === 'newest' ? 'Newest' : 'Oldest'}
                  </SwiftButton>
                </ContextMenu.Trigger>
                <ContextMenu.Items>
                  <SwiftButton
                    systemImage={sortOrder === 'newest' ? 'checkmark' : undefined}
                    onPress={() => setSortOrder('newest')}
                  >
                    Newest First
                  </SwiftButton>
                  <SwiftButton
                    systemImage={sortOrder === 'oldest' ? 'checkmark' : undefined}
                    onPress={() => setSortOrder('oldest')}
                  >
                    Oldest First
                  </SwiftButton>
                </ContextMenu.Items>
              </ContextMenu>
            </Host>

            {/* Language filter - native ContextMenu */}
            {usedLanguages.length > 0 && (
              <Host style={[styles.menuHost, { minWidth: langFilter ? LANG_BASE_WIDTH + (getLanguageByCode(langFilter)?.name ?? langFilter).length * LANG_CHAR_WIDTH : LANG_DEFAULT_WIDTH }]} colorScheme={colorScheme ?? 'light'}>
                <ContextMenu activationMethod="singlePress">
                  <ContextMenu.Trigger>
                    <SwiftButton systemImage="globe" variant="plain" controlSize="small">
                      {langFilter
                        ? getLanguageByCode(langFilter)?.name ?? langFilter
                        : 'Language'}
                    </SwiftButton>
                  </ContextMenu.Trigger>
                  <ContextMenu.Items>
                    <SwiftButton
                      systemImage={langFilter === '' ? 'checkmark' : undefined}
                      onPress={() => setLangFilter('')}
                    >
                      All Languages
                    </SwiftButton>
                    {usedLanguages.map((l) => (
                      <SwiftButton
                        key={l.code}
                        systemImage={langFilter === l.code ? 'checkmark' : undefined}
                        onPress={() => setLangFilter(l.code)}
                      >
                        {l.name}
                      </SwiftButton>
                    ))}
                  </ContextMenu.Items>
                </ContextMenu>
              </Host>
            )}
          </ScrollView>

        </View>
      )}

      {/* Conversation list */}
      <FlatList
        data={filteredConversations}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={[
          styles.listContent,
          filteredConversations.length === 0 && styles.emptyList,
        ]}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <IconSymbol
              name={conversations.length === 0 ? 'clock.fill' : 'line.3.horizontal.decrease'}
              size={32}
              color={mutedColor}
            />
            <ThemedText style={[styles.emptyText, { color: mutedColor }]}>
              {conversations.length === 0
                ? 'No conversations yet'
                : 'No conversations match the filters'}
            </ThemedText>
          </View>
        }
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
  },
  clearAll: {
    fontSize: 14,
    fontWeight: '600',
  },

  searchWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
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

  // Filters
  filtersArea: {
    paddingHorizontal: 20,
    gap: 10,
    marginBottom: 8,
  },
  filterRow: {
    gap: 8,
    paddingRight: 20,
  },
  menuHost: {
    height: 32,
  },

  // Conversation list
  listContent: {
    paddingHorizontal: 16,
    gap: 8,
    paddingTop: 4,
    paddingBottom: 20,
  },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  rowContent: {
    flex: 1,
    gap: 3,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  titleText: {
    fontSize: 15,
    fontWeight: '600',
    flex: 1,
  },
  renameInput: {
    fontSize: 15,
    fontWeight: '600',
    borderBottomWidth: 1.5,
    paddingVertical: 2,
  },
  rowMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  langPair: {
    fontSize: 12,
  },
  time: {
    fontSize: 11,
  },
  deleteBtn: {
    padding: 4,
  },
  emptyList: {
    flex: 1,
    justifyContent: 'center',
  },
  emptyContainer: {
    alignItems: 'center',
    padding: 40,
    gap: 10,
  },
  emptyText: {
    fontSize: 15,
  },
});
