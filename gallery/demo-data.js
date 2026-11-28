import {
  Archive,
  BookOpen,
  Copy,
  FileText,
  Folder,
  FolderPlus,
  Inbox,
  Moon,
  Palette,
  PanelLeft,
  Pencil,
  Pin,
  Plus,
  Search,
  Settings,
  Share2,
  Star,
  Sun,
  Tag,
  Terminal,
  Trash2,
} from 'lucide-svelte';

// The same small desk is used by the tree, the workspace and the palette, so
// the sections read as one product rather than three unrelated samples.
export const noteTree = [
  { id: 'inbox', label: 'Inbox', icon: Inbox, children: [], meta: 3 },
  {
    id: 'work',
    label: 'Work',
    icon: Folder,
    children: [
      {
        id: 'work/monos',
        label: 'Monos',
        icon: Folder,
        children: [
          { id: 'work/monos/roadmap', label: 'Roadmap.md', icon: FileText },
          { id: 'work/monos/tokens', label: 'Tokens and themes.md', icon: FileText },
          { id: 'work/monos/release', label: 'Release checklist.md', icon: FileText },
        ],
      },
      { id: 'work/standup', label: 'Standup notes.md', icon: FileText },
      { id: 'work/hiring', label: 'Hiring plan.md', icon: FileText, disabled: true },
    ],
  },
  {
    id: 'home',
    label: 'Home',
    icon: Folder,
    children: [
      {
        id: 'home/recipes',
        label: 'Recipes',
        icon: BookOpen,
        children: [{ id: 'home/recipes/bread', label: 'Rye bread.md', icon: FileText }],
      },
      { id: 'home/garden', label: 'Garden.md', icon: FileText },
    ],
  },
  { id: 'archive', label: 'Archive', icon: Archive, children: [], meta: 128 },
];

export const noteMenu = [
  { value: 'open', label: 'Open', icon: FileText, shortcut: 'enter' },
  { value: 'rename', label: 'Rename', icon: Pencil, shortcut: 'f2' },
  { value: 'duplicate', label: 'Duplicate', icon: Copy, shortcut: 'mod+d' },
  { value: 'pin', label: 'Pin to top', icon: Pin, checked: false },
  { separator: true },
  {
    value: 'move',
    label: 'Move to',
    icon: Folder,
    items: [
      { value: 'move:inbox', label: 'Inbox', icon: Inbox },
      { value: 'move:work', label: 'Work', icon: Folder },
      { value: 'move:home', label: 'Home', icon: Folder },
      { separator: true },
      { value: 'move:archive', label: 'Archive', icon: Archive },
    ],
  },
  {
    value: 'tag',
    label: 'Tag',
    icon: Tag,
    items: [
      { heading: 'Colour' },
      { value: 'tag:red', label: 'Urgent' },
      { value: 'tag:green', label: 'Done' },
      { value: 'tag:blue', label: 'Reference' },
    ],
  },
  { value: 'share', label: 'Share', icon: Share2, disabled: true },
  { separator: true },
  { value: 'delete', label: 'Delete', icon: Trash2, danger: true, shortcut: 'backspace' },
];

export const commands = [
  { value: 'new-note', label: 'New note', group: 'Notes', icon: Plus, shortcut: 'mod+n', keywords: ['create', 'add'] },
  { value: 'new-folder', label: 'New folder', group: 'Notes', icon: FolderPlus, shortcut: 'mod+shift+n' },
  {
    value: 'search',
    label: 'Search in notes',
    group: 'Notes',
    icon: Search,
    shortcut: 'mod+shift+f',
    keywords: ['find', 'grep'],
  },
  { value: 'favorite', label: 'Add to favorites', group: 'Notes', icon: Star },
  { value: 'archive', label: 'Archive note', group: 'Notes', icon: Archive, hint: 'Moves it out of the board' },
  { value: 'sidebar', label: 'Toggle sidebar', group: 'View', icon: PanelLeft, shortcut: 'mod+b' },
  { value: 'terminal', label: 'Toggle terminal', group: 'View', icon: Terminal, shortcut: 'ctrl+`' },
  { value: 'light', label: 'Switch to light mode', group: 'Appearance', icon: Sun, keywords: ['theme', 'day'] },
  { value: 'dark', label: 'Switch to dark mode', group: 'Appearance', icon: Moon, keywords: ['theme', 'night'] },
  {
    value: 'palette',
    label: 'Change palette',
    group: 'Appearance',
    icon: Palette,
    hint: 'Gruvbox, Nord and four more',
  },
  { value: 'settings', label: 'Open settings', group: 'Desk', icon: Settings, shortcut: 'mod+,' },
  { value: 'sync', label: 'Sync with git', group: 'Desk', icon: Share2, disabled: true, hint: 'No remote' },
];
