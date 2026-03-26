import { BlockRegistryEntry, BlockCategoryGroup } from '@/types/blocks';

// ─── Individual Block Definitions ───────────────────────────
const allBlocks: BlockRegistryEntry[] = [
    // ═══ Data Blocks ══════════════════════════════════════════
    {
        type: 'table', category: 'data',
        label: 'Table', labelAr: 'جدول',
        icon: 'Table2', description: 'Display data in rows and columns', descriptionAr: 'عرض البيانات في صفوف وأعمدة',
        defaultProps: { 
            showSearch: true, 
            showPagination: true, 
            showActions: true, 
            showAddButton: true, 
            pageSize: 10, 
            rowSize: 'normal',
            actionStyle: 'icons',
            addButtonLabel: '+ إضافة سجل',
            columnLabels: {}
        },
        defaultStyles: { 
            padding: '24px', 
            borderRadius: '16px',
            backgroundColor: 'rgba(255,255,255,0.02)',
            borderWidth: '1px',
            borderColor: 'rgba(255,255,255,0.05)',
            borderStyle: 'solid'
        },
    },
    {
        type: 'list', category: 'data',
        label: 'List', labelAr: 'قائمة',
        icon: 'List', description: 'Display items in a list or grid', descriptionAr: 'عرض العناصر في قائمة أو شبكة',
        defaultProps: { 
            listLayout: 'grid', 
            cardLayout: 'vertical',
            showSearch: true,
            searchPlaceholder: 'ابحث...',
            searchFields: [],
            showShowMore: true,
            initialLimit: 6,
            showMoreBtn: true,
            moreBtnLabel: 'التفاصيل',
            mainFields: [
                { key: 'title', label: 'العنوان', type: 'heading', visible: true },
                { key: 'status', label: 'الحالة', type: 'tag', visible: true }
            ],
            secondaryFields: []
        },
        defaultStyles: { padding: '32px', gap: '20px' },
    },
    {
        type: 'chart', category: 'data',
        label: 'Chart', labelAr: 'رسم بياني',
        icon: 'BarChart3', description: 'Visualize data with charts', descriptionAr: 'عرض البيانات كرسوم بيانية',
        defaultProps: { 
            chartType: 'bar', 
            colorScheme: 'purple',
            height: 300,
            showGrid: true,
            showLabels: true
        },
        defaultStyles: { 
            padding: '24px', 
            borderRadius: '20px',
            backgroundColor: 'rgba(255,255,255,0.02)',
            borderWidth: '1px',
            borderColor: 'rgba(255,255,255,0.05)',
            borderStyle: 'solid'
        },
    },
    {
        type: 'list-details', category: 'data',
        label: 'List Details', labelAr: 'تفاصيل السجل',
        icon: 'Layout', description: 'Display premium details of a specific item', descriptionAr: 'عرض تفاصيل سجل محدد بتصميم راقٍ',
        defaultProps: { 
            masterBlockId: '',
            linkType: 'direct',
            linkField: 'id',
            mainFields: [
                { key: 'image', label: 'الصورة', type: 'image', visible: true },
                { key: 'title', label: 'العنوان', type: 'heading', visible: true },
                { key: 'description', label: 'الوصف', type: 'text', visible: true },
                { key: 'status', label: 'الحالة', type: 'tag', visible: true }
            ],
            secondaryFields: [],
            showSecondary: true,
            layout: 'standard'
        },
        defaultStyles: { 
            padding: '40px', 
            borderRadius: '24px', 
            backgroundColor: 'rgba(255,255,255,0.02)',
            borderWidth: '1px',
            borderColor: 'rgba(255,255,255,0.05)',
            borderStyle: 'solid'
        },
    },
    {
        type: 'kanban', category: 'data',
        label: 'Kanban', labelAr: 'لوحة كانبان',
        icon: 'Columns3', description: 'Kanban board for tasks', descriptionAr: 'لوحة كانبان لتتبع المهام',
        defaultProps: { 
            columns: ['جديد', 'قيد التنفيذ', 'مكتمل'],
            cardStyle: 'standard',
            columnWidth: '300px'
        },
        defaultStyles: { 
            padding: '24px', 
            minHeight: '500px',
            backgroundColor: 'transparent'
        },
    },
    {
        type: 'calendar', category: 'data',
        label: 'Calendar', labelAr: 'تقويم',
        icon: 'CalendarDays', description: 'Display events on calendar', descriptionAr: 'عرض الأحداث على التقويم',
        defaultProps: { 
            view: 'month',
            firstDayOfWeek: 0,
            showTodayBtn: true
        },
        defaultStyles: { 
            padding: '24px', 
            minHeight: '600px',
            backgroundColor: 'rgba(255,255,255,0.02)',
            borderRadius: '16px'
        },
    },
    {
        type: 'stats', category: 'data',
        label: 'Statistics', labelAr: 'إحصائيات',
        icon: 'TrendingUp', description: 'Display key metrics', descriptionAr: 'عرض مؤشرات الأداء',
        defaultProps: { 
            cols: 3,
            items: [
                { label: 'المستخدمين', value: '12,450', change: '+12%', icon: 'Users' },
                { label: 'المبيعات', value: '84,290', change: '+18%', icon: 'TrendingUp' },
                { label: 'الطلبات', value: '3,821', change: '+5%', icon: 'ShoppingBag' }
            ],
            cardStyle: 'dark',
            showIcons: true,
            showChange: true
        },
        defaultStyles: { padding: '32px' },
    },

    // ═══ Input Blocks (Forms) ═════════════════════════════════
    {
        type: 'form', category: 'input',
        label: 'Form', labelAr: 'نموذج',
        icon: 'FileInput', description: 'Collect data via forms', descriptionAr: 'جمع البيانات عبر النماذج',
        defaultProps: { 
            title: 'إرسال بيانات',
            showTitle: true,
            submitLabel: 'إرسال', 
            gridCols: 1,
            fields: [],
            btnStyle: 'solid'
        },
        defaultStyles: { 
            padding: '32px', 
            borderRadius: '20px',
            backgroundColor: 'rgba(255,255,255,0.02)',
            maxWidth: '800px',
            margin: '0 auto',
            borderWidth: '1px',
            borderColor: 'rgba(255,255,255,0.05)',
            borderStyle: 'solid'
        },
    },

    // ═══ Content Blocks (Composite Sections) ═══════════════════
    {
        type: 'hero', category: 'content',
        label: 'Hero', labelAr: 'بطل الصفحة',
        icon: 'Sparkles', description: 'Hero section with CTA', descriptionAr: 'قسم رئيسي مع دعوة للإجراء',
        defaultProps: { 
            title: 'مرحباً بك في مستقبل الأعمال', 
            subtitle: 'أنشئ أدوات العمل والأنظمة البرمجية بسرعة فائقة وبدون تعقيد.', 
            ctaText: 'ابدأ الآن مجاناً', 
            secondaryBtnText: 'شاهد العرض',
            showSecondary: true,
            align: 'center',
            size: 'large'
        },
        defaultStyles: { 
            padding: '100px 24px', 
            textAlign: 'center', 
            minHeight: '500px',
            backgroundGradient: 'linear-gradient(180deg, rgba(108,92,231,0.1) 0%, transparent 100%)'
        },
    },
    {
        type: 'cta', category: 'content',
        label: 'Call to Action', labelAr: 'دعوة للإجراء',
        icon: 'Megaphone', description: 'CTA section with heading, text & buttons', descriptionAr: 'قسم دعوة للإجراء مع عنوان ونص وأزرار',
        defaultProps: { 
            title: 'هل أنت جاهز للتحول الرقمي؟', 
            subtitle: 'انضم إلى أكثر من 5000 شركة تبني مستقبلها معنا.', 
            primaryBtn: 'سجل الآن', 
            secondaryBtn: 'تواصل مع المبيعات' 
        },
        defaultStyles: { 
            padding: '80px 32px', 
            textAlign: 'center',
            backgroundColor: 'rgba(108,92,231,0.05)',
            borderRadius: '24px',
            margin: '40px 0'
        },
    },
    {
        type: 'features', category: 'content',
        label: 'Features', labelAr: 'المميزات',
        icon: 'LayoutGrid', description: 'Feature cards grid', descriptionAr: 'شبكة بطاقات المميزات',
        defaultProps: { 
            columns: 3,
            items: [
                { icon: '⚡', title: 'أداء صاروخي', description: 'تم تحسين كل جزء من النظام لضمان أعلى سرعة ممكنة.' },
                { icon: '🔒', title: 'أمان متطور', description: 'بياناتك مشفرة ومحمية بأحدث معايير الأمن السيبراني.' },
                { icon: '🌐', title: 'تكامل شامل', description: 'اربط أدواتك المفضلة بسهولة عبر واجهاتنا البرمجية.' }
            ]
        },
        defaultStyles: { padding: '60px 24px' },
    },
    {
        type: 'pricing', category: 'content',
        label: 'Pricing', labelAr: 'الأسعار',
        icon: 'CreditCard', description: 'Pricing table', descriptionAr: 'جدول الأسعار',
        defaultProps: { 
            plans: [
                { name: 'الأساسية', price: '0', period: 'شهرياً', features: ['5 مشاريع', 'دعم مجتمعي'], buttonText: 'ابدأ مجاناً' },
                { name: 'المحترفة', price: '49', period: 'شهرياً', features: ['مشاريع غير محدودة', 'دعم فني 24/7'], buttonText: 'اشترك الآن', highlight: true }
            ] 
        },
        defaultStyles: { padding: '80px 24px' },
    },
    /* {
        type: 'gallery', category: 'content',
        label: 'Gallery', labelAr: 'معرض صور',
        icon: 'Image', description: 'Image gallery grid', descriptionAr: 'شبكة معرض الصور',
        defaultProps: { columns: 3, images: [] },
        defaultStyles: { padding: '24px' },
    }, */
    /* {
        type: 'faq', category: 'content',
        label: 'FAQ', labelAr: 'الأسئلة الشائعة',
        icon: 'HelpCircle', description: 'Frequently asked questions', descriptionAr: 'قائمة الأسئلة الشائعة',
        defaultProps: { 
            title: 'الأسئلة الأكثر شيوعاً',
            items: [
                { q: 'هل يمكنني إلغاء اشتراكي في أي وقت؟', a: 'نعم، يمكنك إلغاء الاشتراك من إعدادات حسابك دون أي قيود.' },
                { q: 'كيف أحصل على الدعم الفني؟', a: 'نحن متاحون عبر الشات المباشر والبريد الإلكتروني على مدار الساعة.' }
            ] 
        },
        defaultStyles: { padding: '60px 24px', maxWidth: '900px', margin: '0 auto' },
    }, */
    /* {
        type: 'testimonials', category: 'content',
        label: 'Testimonials', labelAr: 'آراء العملاء',
        icon: 'MessageSquareQuote', description: 'Customer reviews & testimonials', descriptionAr: 'آراء وتقييمات العملاء',
        defaultProps: { 
            title: 'ماذا يقول عملاؤنا؟',
            items: [
                { name: 'عبدالله علي', role: 'مدير تقني', quote: 'أفضل منصة استخدمتها لبناء الأدوات الداخلية لشركتي.' },
                { name: 'سارة خالد', role: 'مصممة واجهات', quote: 'المرونة في التصميم وسهولة الاستخدام مذهلة حقاً.' }
            ] 
        },
        defaultStyles: { padding: '80px 24px' },
    }, */
    /* {
        type: 'timeline', category: 'content',
        label: 'Timeline', labelAr: 'خط زمني',
        icon: 'GitCommit', description: 'Chronological timeline', descriptionAr: 'عرض الأحداث بتسلسل زمني',
        defaultProps: { steps: [{ title: 'الخطوة 1', desc: 'وصف الخطوة' }] },
        defaultStyles: { padding: '24px' },
    }, */
    /* {
        type: 'contact', category: 'content',
        label: 'Contact', labelAr: 'تواصل معنا',
        icon: 'Mail', description: 'Contact section with form & info', descriptionAr: 'قسم تواصل يحتوي نموذج ومعلومات الاتصال',
        defaultProps: { title: 'تواصل معنا', email: 'info@example.com', phone: '+966 555 1234', address: 'الرياض، المملكة العربية السعودية' },
        defaultStyles: { padding: '40px 24px' },
    }, */

    // ═══ Basic Elements ═══════════════════════════════════════
    {
        type: 'text', category: 'content',
        label: 'Text', labelAr: 'نص',
        icon: 'Type', description: 'Simple text block', descriptionAr: 'كتلة نصية بسيطة',
        defaultProps: { content: 'اكتب نصك هنا...', element: 'p' },
        defaultStyles: { padding: '12px 0', fontSize: '16px', lineHeight: '1.6' },
    },
    {
        type: 'image', category: 'content',
        label: 'Image', labelAr: 'صورة',
        icon: 'Image', description: 'Display an image', descriptionAr: 'عرض صورة',
        defaultProps: { url: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=1200', alt: '', fit: 'cover' },
        defaultStyles: { borderRadius: '16px', margin: '20px 0' },
    },
    {
        type: 'button', category: 'content',
        label: 'Button', labelAr: 'زر',
        icon: 'SquareMousePointer', description: 'Clickable button', descriptionAr: 'زر قابل للنقر',
        defaultProps: { label: 'انقر هنا', variant: 'primary', size: 'medium', width: 'auto' },
        defaultStyles: { padding: '12px 24px', borderRadius: '10px' },
    },
    {
        type: 'section-header', category: 'content',
        label: 'Section Header', labelAr: 'عنوان قسم',
        icon: 'Heading1', description: 'Heading with subtitle', descriptionAr: 'عنوان مع نص فرعي',
        defaultProps: { title: 'عنوان القسم الرئيسي', subtitle: 'وصف فرعي قصير يوضح تفاصيل أكثر عن هذا القسم ومحتواه.', size: 'medium', align: 'center' },
        defaultStyles: { padding: '48px 0', textAlign: 'center' },
    },

    // ═══ Layout Blocks ════════════════════════════════════════
    /* {
        type: 'container', category: 'layout',
        label: 'Container', labelAr: 'حاوية',
        icon: 'Square', description: 'Group blocks together', descriptionAr: 'تجميع الكتل معاً',
        defaultProps: { direction: 'vertical', gap: '20px', align: 'stretch' },
        defaultStyles: { padding: '24px', borderRadius: '16px' },
    }, */
    /* {
        type: 'split', category: 'layout',
        label: 'Split View', labelAr: 'تقسيم',
        icon: 'PanelLeft', description: '2 or 3 column layout', descriptionAr: 'تخطيط عمودين أو ثلاثة',
        defaultProps: { columns: 2, ratio: '1:1', gap: '24px' },
        defaultStyles: { padding: '24px' },
    }, */
    /* {
        type: 'tabs', category: 'layout',
        label: 'Tabs', labelAr: 'تبويبات',
        icon: 'PanelTop', description: 'Tabbed content', descriptionAr: 'محتوى مبوب',
        defaultProps: { tabs: [{ id: 'tab1', label: 'التبويب الأول' }] },
        defaultStyles: {},
    }, */
    /* {
        type: 'modal', category: 'layout',
        label: 'Modal', labelAr: 'نافذة منبثقة',
        icon: 'Maximize2', description: 'Popup modal dialog', descriptionAr: 'نافذة حوار منبثقة',
        defaultProps: { title: 'عنوان النافذة', open: false },
        defaultStyles: { padding: '24px', borderRadius: '16px' },
    }, */

    // ═══ Auth & Utility ═══════════════════════════════════════
    /* {
        type: 'login', category: 'auth',
        label: 'Login', labelAr: 'تسجيل الدخول',
        icon: 'LogIn', description: 'Login form', descriptionAr: 'نموذج تسجيل الدخول',
        defaultProps: { showRemember: true, showForgot: true, showSocial: false },
        defaultStyles: { padding: '40px', maxWidth: '420px', margin: '0 auto' },
    }, */
    /* {
        type: 'signup', category: 'auth',
        label: 'Sign Up', labelAr: 'إنشاء حساب',
        icon: 'UserPlus', description: 'Signup form', descriptionAr: 'نموذج إنشاء حساب جديد',
        defaultProps: { showTerms: true },
        defaultStyles: { padding: '40px', maxWidth: '420px', margin: '0 auto' },
    }, */
    /* {
        type: 'forgot-password', category: 'auth',
        label: 'Forgot Password', labelAr: 'نسيت كلمة المرور',
        icon: 'KeyRound', description: 'Password reset', descriptionAr: 'استعادة كلمة المرور',
        defaultProps: {},
        defaultStyles: { padding: '40px', maxWidth: '420px', margin: '0 auto' },
    }, */
    /* {
        type: 'user-profile', category: 'auth',
        label: 'User Profile', labelAr: 'الملف الشخصي',
        icon: 'UserCog', description: 'User account details', descriptionAr: 'تفاصيل وإعدادات حساب المستخدم',
        defaultProps: { showAvatar: true, fields: ['الاسم', 'البريد'] },
        defaultStyles: { padding: '24px', borderRadius: '16px' },
    }, */
    /* {
        type: 'error-404', category: 'auth',
        label: '404 Error', labelAr: 'صفحة غير موجودة',
        icon: 'FileX2', description: '404 error page', descriptionAr: 'صفحة خطأ 404',
        defaultProps: { message: 'عذراً، الصفحة التي تبحث عنها غير موجودة.', showHomeLink: true },
        defaultStyles: { padding: '100px 24px', textAlign: 'center' },
    }, */
    /* {
        type: 'access-denied', category: 'auth',
        label: 'Access Denied', labelAr: 'الوصول مرفوض',
        icon: 'ShieldX', description: 'Unauthorized access', descriptionAr: 'صفحة رفض الوصول',
        defaultProps: { message: 'ليس لديك الصلاحيات الكافية للوصول لهذه الصفحة.' },
        defaultStyles: { padding: '100px 24px', textAlign: 'center' },
    }, */

    // ═══ Navigation ═══════════════════════════════════════════
    {
        type: 'navbar', category: 'navigation',
        label: 'Navbar', labelAr: 'شريط التنقل',
        icon: 'Menu', description: 'Top navigation bar', descriptionAr: 'شريط التنقل العلوي',
        defaultProps: { brand: 'شعارك', logoPosition: 'right', bg: 'blur', showLogin: true },
        defaultStyles: { padding: '16px 32px' },
    },
    /* {
        type: 'footer', category: 'navigation',
        label: 'Footer', labelAr: 'التذييل',
        icon: 'PanelBottom', description: 'Page footer', descriptionAr: 'تذييل الصفحة',
        defaultProps: { columns: [], copyright: 'جميع الحقوق محفوظة © 2026' },
        defaultStyles: { padding: '60px 24px', backgroundColor: '#0B0D11' },
    }, */
    {
        type: 'sidebar-nav', category: 'navigation',
        label: 'Sidebar', labelAr: 'القائمة الجانبية',
        icon: 'PanelLeftClose', description: 'Side navigation', descriptionAr: 'قائمة التنقل الجانبية',
        defaultProps: { brand: 'لوحة التحكم', collapsible: true, links: [] },
        defaultStyles: { backgroundColor: '#1A1D23' },
    },
];

// ─── Categories ─────────────────────────────────────────────
export const blockCategories: BlockCategoryGroup[] = [
    { id: 'content', label: 'Content', labelAr: 'المحتوى', blocks: allBlocks.filter(b => b.category === 'content') },
    { id: 'data', label: 'Data', labelAr: 'البيانات', blocks: allBlocks.filter(b => b.category === 'data') },
    { id: 'input', label: 'Forms & Input', labelAr: 'النماذج والإدخال', blocks: allBlocks.filter(b => b.category === 'input') },
    { id: 'layout', label: 'Layout', labelAr: 'التخطيط', blocks: allBlocks.filter(b => b.category === 'layout') },
    { id: 'auth', label: 'Auth & Utility', labelAr: 'المصادقة والأدوات', blocks: allBlocks.filter(b => b.category === 'auth') },
    { id: 'navigation', label: 'Navigation', labelAr: 'التنقل', blocks: allBlocks.filter(b => b.category === 'navigation') },
];

export function getBlockDef(type: string): BlockRegistryEntry | undefined {
    return allBlocks.find(b => b.type === type);
}

export { allBlocks };
