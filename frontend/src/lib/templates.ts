import { Project, Query, Workflow } from '@/types/project';
import { Block } from '@/types/blocks';

const genId = () => `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

// ─── Helper: create a block ──────────────────────────────────
function b(type: string, label: string, order: number, props: Record<string, unknown>, styles?: Record<string, unknown>): Block {
    return {
        id: genId() + `_${order}`,
        type: type as Block['type'],
        label,
        order,
        props,
        styles: { padding: '16px', ...styles },
        visible: true,
    };
}

// ═══════════════════════════════════════════════════════════════
// ═══ CRM Template ═════════════════════════════════════════════
// ═══════════════════════════════════════════════════════════════
export function createCRMTemplate(): Project {
    const now = new Date().toISOString();
    const pid = genId();

    // ── Queries ──
    const queries: Query[] = [
        {
            id: `q_customers_${pid}`,
            name: 'جلب العملاء',
            dataSourceId: '',
            type: 'sql',
            sql: `SELECT id, name, email, phone, status, city, created_at FROM customers ORDER BY created_at DESC LIMIT {{limit}}`,
            variables: [{ name: 'limit', defaultValue: '50', source: 'manual' }],
            filters: [],
            runOnLoad: true,
            sortField: 'created_at',
            sortDirection: 'desc',
            limit: 50,
        },
        {
            id: `q_stats_${pid}`,
            name: 'إحصائيات العملاء',
            dataSourceId: '',
            type: 'sql',
            sql: `SELECT 
                COUNT(*) as total,
                COUNT(*) FILTER (WHERE status = 'active') as active,
                COUNT(*) FILTER (WHERE status = 'inactive') as inactive,
                COUNT(*) FILTER (WHERE created_at > NOW() - INTERVAL '30 days') as new_this_month
            FROM customers`,
            variables: [],
            filters: [],
            runOnLoad: true,
        },
        {
            id: `q_revenue_${pid}`,
            name: 'الإيرادات الشهرية',
            dataSourceId: '',
            type: 'sql',
            sql: `SELECT DATE_TRUNC('month', order_date) as month, SUM(total) as revenue FROM orders GROUP BY month ORDER BY month DESC LIMIT 12`,
            variables: [],
            filters: [],
            runOnLoad: true,
        },
    ];

    // ── Workflows ──
    const workflows: Workflow[] = [
        {
            id: `wf_new_customer_${pid}`,
            name: 'ترحيب بعميل جديد',
            active: true,
            trigger: { type: 'form_submit', config: { blockId: 'add_customer_form' } },
            steps: [
                { id: `s1_${pid}`, type: 'create_record', config: { table: 'customers', data: '{"name": "{{name}}", "email": "{{email}}", "phone": "{{phone}}", "status": "active"}' } },
                { id: `s2_${pid}`, type: 'send_email', config: { to: '{{email}}', subject: 'أهلاً بك في خدماتنا!', body: 'مرحباً {{name}},\n\nشكراً لانضمامك! سنتواصل معك قريباً.' } },
            ],
        },
    ];

    // ── Pages ──
    const dashboardPage = {
        id: `page_dash_${pid}`, name: 'لوحة التحكم', path: '/', icon: 'Home', isHomePage: true,
        blocks: [
            b('section-header', 'عنوان اللوحة', 0, {
                title: 'لوحة إدارة العملاء',
                subtitle: 'نظرة عامة على أعمالك وعملائك',
                alignment: 'center',
                size: 'large',
            }, { padding: '40px 24px', background: 'linear-gradient(135deg, #6C5CE718, #00B4D810)', borderRadius: '16px' }),

            b('stats', 'إحصائيات', 1, {
                columns: [
                    { label: 'إجمالي العملاء', value: '1,247', change: '+12%', icon: '👥', color: '#6C5CE7' },
                    { label: 'عملاء فعّالون', value: '943', change: '+5%', icon: '✅', color: '#51CF66' },
                    { label: 'عملاء جُدد (هذا الشهر)', value: '87', change: '+23%', icon: '🆕', color: '#00B4D8' },
                    { label: 'الإيرادات', value: '₪ 154,320', change: '+8%', icon: '💰', color: '#FF9F43' },
                ],
            }, { padding: '24px' }),

            b('chart', 'رسم الإيرادات', 2, {
                chartType: 'bar',
                title: 'الإيرادات الشهرية',
                data: [
                    { month: 'يناير', revenue: 12400 },
                    { month: 'فبراير', revenue: 15800 },
                    { month: 'مارس', revenue: 13200 },
                    { month: 'أبريل', revenue: 18900 },
                    { month: 'مايو', revenue: 22100 },
                    { month: 'يونيو', revenue: 19700 },
                ],
                xKey: 'month', yKey: 'revenue',
            }, { padding: '24px', minHeight: '320px', borderRadius: '14px', background: '#13161D' }),

            b('table', 'آخر العملاء', 3, {
                title: 'أحدث العملاء',
                columns: [
                    { key: 'name', label: 'الاسم' },
                    { key: 'email', label: 'البريد' },
                    { key: 'phone', label: 'الهاتف' },
                    { key: 'status', label: 'الحالة' },
                    { key: 'city', label: 'المدينة' },
                ],
                editable: false,
                allowExport: true,
                pageSize: 10,
                sampleData: [
                    { name: 'أحمد محمد', email: 'ahmed@example.com', phone: '0551234567', status: 'فعّال', city: 'الرياض' },
                    { name: 'فاطمة علي', email: 'fatima@example.com', phone: '0559876543', status: 'فعّال', city: 'جدة' },
                    { name: 'خالد عبدالله', email: 'khaled@example.com', phone: '0557654321', status: 'معلّق', city: 'الدمام' },
                    { name: 'نورة سعد', email: 'noura@example.com', phone: '0553456789', status: 'فعّال', city: 'الرياض' },
                    { name: 'محمد يوسف', email: 'mohammad@example.com', phone: '0558765432', status: 'غير فعّال', city: 'مكة' },
                ],
            }, { padding: '0', borderRadius: '14px' }),
        ],
    };

    const customersPage = {
        id: `page_customers_${pid}`, name: 'العملاء', path: '/customers', icon: 'Users',
        blocks: [
            b('section-header', 'عنوان العملاء', 0, {
                title: 'إدارة العملاء',
                subtitle: 'عرض وإدارة قاعدة بيانات العملاء',
                alignment: 'right',
            }, { padding: '24px' }),

            b('table', 'جدول العملاء', 1, {
                title: 'جميع العملاء',
                columns: [
                    { key: 'id', label: '#' },
                    { key: 'name', label: 'الاسم' },
                    { key: 'email', label: 'البريد الإلكتروني' },
                    { key: 'phone', label: 'الهاتف' },
                    { key: 'status', label: 'الحالة' },
                    { key: 'city', label: 'المدينة' },
                    { key: 'created_at', label: 'تاريخ التسجيل' },
                ],
                editable: true,
                allowExport: true,
                pageSize: 25,
                sampleData: [
                    { id: 1, name: 'أحمد محمد', email: 'ahmed@example.com', phone: '0551234567', status: 'فعّال', city: 'الرياض', created_at: '2024-01-15' },
                    { id: 2, name: 'فاطمة علي', email: 'fatima@example.com', phone: '0559876543', status: 'فعّال', city: 'جدة', created_at: '2024-02-20' },
                    { id: 3, name: 'خالد عبدالله', email: 'khaled@example.com', phone: '0557654321', status: 'معلّق', city: 'الدمام', created_at: '2024-03-10' },
                    { id: 4, name: 'نورة سعد', email: 'noura@example.com', phone: '0553456789', status: 'فعّال', city: 'الرياض', created_at: '2024-03-22' },
                    { id: 5, name: 'محمد يوسف', email: 'mohammad@example.com', phone: '0558765432', status: 'غير فعّال', city: 'مكة', created_at: '2024-04-01' },
                    { id: 6, name: 'سارة أحمد', email: 'sara@example.com', phone: '0556543210', status: 'فعّال', city: 'المدينة', created_at: '2024-04-12' },
                    { id: 7, name: 'عمر حسن', email: 'omar@example.com', phone: '0554321098', status: 'فعّال', city: 'تبوك', created_at: '2024-04-20' },
                ],
            }, { padding: '0', borderRadius: '14px' }),
        ],
    };

    const addCustomerPage = {
        id: `page_add_${pid}`, name: 'إضافة عميل', path: '/add-customer', icon: 'UserPlus',
        blocks: [
            b('section-header', 'عنوان الإضافة', 0, {
                title: 'إضافة عميل جديد',
                subtitle: 'أدخل بيانات العميل لتسجيله في النظام',
                alignment: 'right',
            }, { padding: '24px' }),

            b('form', 'نموذج العميل', 1, {
                formId: 'add_customer_form',
                fields: [
                    { name: 'name', label: 'الاسم الكامل', type: 'text', required: true, placeholder: 'أدخل اسم العميل' },
                    { name: 'email', label: 'البريد الإلكتروني', type: 'email', required: true, placeholder: 'user@example.com' },
                    { name: 'phone', label: 'رقم الهاتف', type: 'tel', required: true, placeholder: '05XXXXXXXX' },
                    { name: 'city', label: 'المدينة', type: 'select', options: ['الرياض', 'جدة', 'الدمام', 'مكة', 'المدينة', 'تبوك', 'أخرى'] },
                    { name: 'notes', label: 'ملاحظات', type: 'textarea', placeholder: 'ملاحظات إضافية عن العميل...' },
                ],
                submitLabel: 'تسجيل العميل',
                submitAction: 'insert',
            }, { padding: '28px', borderRadius: '16px', background: '#13161D', maxWidth: '600px' }),
        ],
    };

    const settingsPage = {
        id: `page_settings_${pid}`, name: 'الإعدادات', path: '/settings', icon: 'Settings',
        blocks: [
            b('section-header', 'عنوان الإعدادات', 0, {
                title: 'إعدادات النظام',
                subtitle: 'تخصيص إعدادات التطبيق',
                alignment: 'right',
            }, { padding: '24px' }),

            b('text', 'ملاحظة', 1, {
                content: 'هنا يمكنك تعديل إعدادات النظام، ربط قواعد البيانات، وإدارة المستخدمين.',
            }, { padding: '16px 24px' }),

            b('form', 'إعدادات عامة', 2, {
                formId: 'settings_form',
                fields: [
                    { name: 'company_name', label: 'اسم الشركة', type: 'text', required: true, placeholder: 'شركتنا', defaultValue: 'شركة Prisoft' },
                    { name: 'support_email', label: 'بريد الدعم', type: 'email', placeholder: 'support@company.com' },
                    { name: 'timezone', label: 'المنطقة الزمنية', type: 'select', options: ['Asia/Riyadh', 'Asia/Dubai', 'UTC'] },
                ],
                submitLabel: 'حفظ الإعدادات',
            }, { padding: '28px', borderRadius: '16px', background: '#13161D', maxWidth: '500px' }),
        ],
    };

    return {
        id: pid,
        name: 'نظام إدارة العملاء — CRM',
        description: 'تطبيق متكامل لإدارة العملاء والمبيعات',
        icon: '🤝',
        theme: {
            primaryColor: '#6C5CE7',
            accentColor: '#00D2FF',
            backgroundColor: '#0B0D11',
            textColor: '#E8ECF1',
            fontFamily: 'IBM Plex Sans Arabic',
            borderRadius: '12px',
            direction: 'rtl',
        },
        pages: [dashboardPage, customersPage, addCustomerPage, settingsPage],
        dataSources: [],
        queries,
        workflows,
        createdAt: now,
        updatedAt: now,
    };
}

// ═══════════════════════════════════════════════════════════════
// ═══ HR Template ══════════════════════════════════════════════
// ═══════════════════════════════════════════════════════════════
export function createHRTemplate(): Project {
    const now = new Date().toISOString();
    const pid = genId();

    return {
        id: pid,
        name: 'إدارة الموارد البشرية — HR',
        description: 'نظام متكامل لإدارة الموظفين',
        icon: '👤',
        theme: {
            primaryColor: '#00B4D8',
            accentColor: '#48CAE4',
            backgroundColor: '#0A1628',
            textColor: '#CAF0F8',
            fontFamily: 'IBM Plex Sans Arabic',
            borderRadius: '14px',
            direction: 'rtl',
        },
        pages: [
            {
                id: `page_hr_dash_${pid}`, name: 'لوحة التحكم', path: '/', icon: 'Home', isHomePage: true,
                blocks: [
                    b('section-header', 'عنوان', 0, { title: 'إدارة الموارد البشرية', subtitle: 'نظرة عامة على الموظفين والأقسام', alignment: 'center', size: 'large' },
                        { padding: '40px 24px', background: 'linear-gradient(135deg, #00B4D818, #48CAE410)', borderRadius: '16px' }),
                    b('stats', 'إحصائيات', 1, {
                        columns: [
                            { label: 'إجمالي الموظفين', value: '348', change: '+4', icon: '👥', color: '#00B4D8' },
                            { label: 'الحضور اليوم', value: '312', change: '89%', icon: '✅', color: '#51CF66' },
                            { label: 'الإجازات', value: '24', change: '-3', icon: '🏝️', color: '#FF9F43' },
                            { label: 'طلبات معلّقة', value: '8', change: '+2', icon: '📋', color: '#FF6B6B' },
                        ],
                    }),
                    b('chart', 'توزيع الأقسام', 2, {
                        chartType: 'bar', title: 'عدد الموظفين حسب القسم',
                        data: [
                            { dept: 'التقنية', count: 85 }, { dept: 'المبيعات', count: 62 },
                            { dept: 'التسويق', count: 41 }, { dept: 'الموارد البشرية', count: 28 },
                            { dept: 'المالية', count: 35 }, { dept: 'الدعم', count: 47 },
                        ], xKey: 'dept', yKey: 'count',
                    }, { padding: '24px', minHeight: '280px', borderRadius: '14px', background: '#0F2035' }),
                    b('table', 'آخر الموظفين', 3, {
                        title: 'الموظفون الجُدد', pageSize: 5,
                        columns: [{ key: 'name', label: 'الاسم' }, { key: 'department', label: 'القسم' }, { key: 'position', label: 'المسمى' }, { key: 'date', label: 'تاريخ التعيين' }],
                        sampleData: [
                            { name: 'علي حسين', department: 'التقنية', position: 'مطوّر', date: '2024-04-01' },
                            { name: 'منى فهد', department: 'التسويق', position: 'مدير حملات', date: '2024-03-25' },
                            { name: 'يوسف أحمد', department: 'المبيعات', position: 'مسؤول مبيعات', date: '2024-03-18' },
                        ],
                    }, { padding: '0', borderRadius: '14px' }),
                ],
            },
            {
                id: `page_hr_emp_${pid}`, name: 'الموظفون', path: '/employees', icon: 'Users',
                blocks: [
                    b('section-header', 'عنوان', 0, { title: 'سجل الموظفين', subtitle: 'عرض وإدارة بيانات جميع الموظفين' }),
                    b('table', 'جدول الموظفين', 1, {
                        title: 'جميع الموظفين', editable: true, allowExport: true, pageSize: 20,
                        columns: [{ key: 'id', label: '#' }, { key: 'name', label: 'الاسم' }, { key: 'email', label: 'البريد' }, { key: 'department', label: 'القسم' }, { key: 'position', label: 'المسمى' }, { key: 'salary', label: 'الراتب' }],
                        sampleData: [
                            { id: 1, name: 'أحمد خالد', email: 'ahmed.k@hr.com', department: 'التقنية', position: 'مدير تقني', salary: '18,000' },
                            { id: 2, name: 'سارة محمد', email: 'sara.m@hr.com', department: 'الموارد البشرية', position: 'أخصائي HR', salary: '12,000' },
                            { id: 3, name: 'عمر ياسر', email: 'omar.y@hr.com', department: 'المبيعات', position: 'مدير مبيعات', salary: '15,000' },
                        ],
                    }, { padding: '0', borderRadius: '14px' }),
                ],
            },
            {
                id: `page_hr_add_${pid}`, name: 'إضافة موظف', path: '/add-employee', icon: 'UserPlus',
                blocks: [
                    b('section-header', 'عنوان', 0, { title: 'تسجيل موظف جديد', subtitle: 'أدخل بيانات الموظف الجديد' }),
                    b('form', 'نموذج الموظف', 1, {
                        formId: 'add_employee_form',
                        fields: [
                            { name: 'name', label: 'الاسم الكامل', type: 'text', required: true },
                            { name: 'email', label: 'البريد الإلكتروني', type: 'email', required: true },
                            { name: 'department', label: 'القسم', type: 'select', options: ['التقنية', 'المبيعات', 'التسويق', 'الموارد البشرية', 'المالية', 'الدعم'] },
                            { name: 'position', label: 'المسمى الوظيفي', type: 'text', required: true },
                            { name: 'salary', label: 'الراتب', type: 'number' },
                            { name: 'start_date', label: 'تاريخ البدء', type: 'date' },
                        ],
                        submitLabel: 'تسجيل الموظف',
                    }, { padding: '28px', borderRadius: '16px', background: '#0F2035', maxWidth: '600px' }),
                ],
            },
        ],
        dataSources: [],
        queries: [
            { id: `q_employees_${pid}`, name: 'جلب الموظفين', dataSourceId: '', type: 'sql', sql: 'SELECT * FROM employees ORDER BY created_at DESC', variables: [], filters: [], runOnLoad: true },
        ],
        workflows: [
            {
                id: `wf_hr_${pid}`, name: 'ترحيب بموظف جديد', active: true,
                trigger: { type: 'form_submit', config: { blockId: 'add_employee_form' } },
                steps: [
                    { id: `s1_hr_${pid}`, type: 'create_record', config: { table: 'employees', data: '{"name": "{{name}}", "email": "{{email}}"}' } },
                    { id: `s2_hr_${pid}`, type: 'send_email', config: { to: '{{email}}', subject: 'مرحباً بك في الفريق!', body: 'أهلاً {{name}}، نحن سعداء بانضمامك.' } },
                ],
            },
        ],
        createdAt: now,
        updatedAt: now,
    };
}

// ═══════════════════════════════════════════════════════════════
// ═══ E-Commerce Template ════════════════════════════════════
// ═══════════════════════════════════════════════════════════════
export function createECommerceTemplate(): Project {
    const now = new Date().toISOString();
    const pid = genId();

    return {
        id: pid,
        name: 'متجر إلكتروني',
        description: 'لوحة إدارة منتجات وطلبات',
        icon: '🛒',
        theme: {
            primaryColor: '#FF6B6B',
            accentColor: '#FECA57',
            backgroundColor: '#1A0E0A',
            textColor: '#F5E6D3',
            fontFamily: 'IBM Plex Sans Arabic',
            borderRadius: '16px',
            direction: 'rtl',
        },
        pages: [
            {
                id: `page_shop_dash_${pid}`, name: 'لوحة التحكم', path: '/', icon: 'Home', isHomePage: true,
                blocks: [
                    b('section-header', 'العنوان', 0, { title: 'لوحة المتجر', subtitle: 'نظرة عامة على المبيعات والمنتجات', alignment: 'center', size: 'large' },
                        { padding: '40px 24px', background: 'linear-gradient(135deg, #FF6B6B18, #FECA5710)', borderRadius: '16px' }),
                    b('stats', 'إحصائيات', 1, {
                        columns: [
                            { label: 'المبيعات اليوم', value: '₪ 8,430', change: '+15%', icon: '💰', color: '#51CF66' },
                            { label: 'الطلبات', value: '124', change: '+8', icon: '📦', color: '#00B4D8' },
                            { label: 'المنتجات', value: '456', change: '+12', icon: '🏷️', color: '#FF9F43' },
                            { label: 'الزوار', value: '3,291', change: '+22%', icon: '👁️', color: '#6C5CE7' },
                        ],
                    }),
                    b('chart', 'مبيعات', 2, {
                        chartType: 'bar', title: 'المبيعات الأسبوعية',
                        data: [
                            { day: 'السبت', sales: 4200 }, { day: 'الأحد', sales: 5800 },
                            { day: 'الإثنين', sales: 3600 }, { day: 'الثلاثاء', sales: 4900 },
                            { day: 'الأربعاء', sales: 6100 }, { day: 'الخميس', sales: 5400 },
                            { day: 'الجمعة', sales: 7200 },
                        ], xKey: 'day', yKey: 'sales',
                    }, { padding: '24px', minHeight: '280px', borderRadius: '14px', background: '#2A1610' }),
                ],
            },
            {
                id: `page_products_${pid}`, name: 'المنتجات', path: '/products', icon: 'Package',
                blocks: [
                    b('section-header', 'عنوان', 0, { title: 'إدارة المنتجات', subtitle: 'عرض وتحرير كتالوج المنتجات' }),
                    b('table', 'جدول المنتجات', 1, {
                        title: 'كتالوج المنتجات', editable: true, allowExport: true, pageSize: 20,
                        columns: [{ key: 'name', label: 'المنتج' }, { key: 'category', label: 'التصنيف' }, { key: 'price', label: 'السعر' }, { key: 'stock', label: 'المخزون' }, { key: 'status', label: 'الحالة' }],
                        sampleData: [
                            { name: 'ساعة ذكية Pro', category: 'إلكترونيات', price: '₪ 899', stock: 45, status: 'متوفر' },
                            { name: 'سماعة لاسلكية', category: 'إلكترونيات', price: '₪ 249', stock: 182, status: 'متوفر' },
                            { name: 'حقيبة جلد طبيعي', category: 'إكسسوارات', price: '₪ 520', stock: 0, status: 'نفد المخزون' },
                            { name: 'عطر فاخر 100ml', category: 'عطور', price: '₪ 380', stock: 67, status: 'متوفر' },
                        ],
                    }),
                ],
            },
            {
                id: `page_orders_${pid}`, name: 'الطلبات', path: '/orders', icon: 'ShoppingCart',
                blocks: [
                    b('section-header', 'عنوان', 0, { title: 'إدارة الطلبات', subtitle: 'تتبع جميع الطلبات الواردة' }),
                    b('kanban', 'لوحة الطلبات', 1, {
                        columns: ['جديد', 'قيد التجهيز', 'تم الشحن', 'مكتمل'],
                    }, { padding: '16px', minHeight: '400px' }),
                ],
            },
        ],
        dataSources: [],
        queries: [
            { id: `q_products_${pid}`, name: 'جلب المنتجات', dataSourceId: '', type: 'sql', sql: 'SELECT * FROM products ORDER BY name', variables: [], filters: [], runOnLoad: true },
        ],
        workflows: [],
        createdAt: now,
        updatedAt: now,
    };
}

// ─── Template Registry ──────────────────────────────────────
export const templateRegistry = [
    { id: 'crm', name: 'نظام CRM', nameEn: 'CRM System', icon: '🤝', color: '#6C5CE7', desc: 'إدارة العملاء والمبيعات — 4 صفحات', create: createCRMTemplate },
    { id: 'hr', name: 'إدارة الموارد البشرية', nameEn: 'HR Management', icon: '👤', color: '#00B4D8', desc: 'إدارة الموظفين والأقسام — 3 صفحات', create: createHRTemplate },
    { id: 'ecommerce', name: 'متجر إلكتروني', nameEn: 'E-Commerce', icon: '🛒', color: '#FF6B6B', desc: 'إدارة المنتجات والطلبات — 3 صفحات', create: createECommerceTemplate },
    { id: 'inventory', name: 'إدارة المخزون', nameEn: 'Inventory Management', icon: '📦', color: '#FF9F43', desc: 'تتبع المخزون والمستودعات — 4 صفحات', create: createInventoryTemplate },
    { id: 'analytics', name: 'لوحة تحليلات', nameEn: 'Analytics Dashboard', icon: '📊', color: '#51CF66', desc: 'رسوم بيانية وتقارير — 3 صفحات', create: createAnalyticsTemplate },
    { id: 'blog', name: 'مدونة', nameEn: 'Blog', icon: '✍️', color: '#A855F7', desc: 'محتوى ومقالات — 4 صفحات', create: createBlogTemplate },
];

// ═══════════════════════════════════════════════════════════════
// ═══ Inventory Management Template ═══════════════════════════
// ═══════════════════════════════════════════════════════════════
export function createInventoryTemplate(): Project {
    const now = new Date().toISOString();
    const pid = genId();

    return {
        id: pid,
        name: 'إدارة المخزون',
        description: 'نظام تتبع المخزون والمستودعات',
        icon: '📦',
        theme: {
            primaryColor: '#FF9F43',
            accentColor: '#FFB347',
            backgroundColor: '#1A1208',
            textColor: '#F5E6D3',
            fontFamily: 'IBM Plex Sans Arabic',
            borderRadius: '14px',
            direction: 'rtl',
        },
        pages: [
            {
                id: `page_inv_dash_${pid}`, name: 'لوحة التحكم', path: '/', icon: 'Home', isHomePage: true,
                blocks: [
                    b('section-header', 'العنوان', 0, { title: 'إدارة المخزون', subtitle: 'نظرة عامة على المخزون والمستودعات', alignment: 'center', size: 'large' },
                        { padding: '40px 24px', background: 'linear-gradient(135deg, #FF9F4318, #FFB34710)', borderRadius: '16px' }),
                    b('stats', 'إحصائيات', 1, {
                        columns: [
                            { label: 'إجمالي المنتجات', value: '1,247', change: '+23', icon: '📦', color: '#FF9F43' },
                            { label: 'قيمة المخزون', value: '₪ 584K', change: '+5%', icon: '💰', color: '#51CF66' },
                            { label: 'منخفض المخزون', value: '18', change: '-3', icon: '⚠️', color: '#FF6B6B' },
                            { label: 'الحركة اليوم', value: '156', change: '+12', icon: '📤', color: '#00B4D8' },
                        ],
                    }),
                    b('chart', 'مخزون حسب الفئة', 2, {
                        chartType: 'pie',
                        title: 'توزيع المخزون',
                        data: [
                            { category: 'إلكترونيات', value: 35 },
                            { category: 'ملابس', value: 28 },
                            { category: 'أثاث', value: 22 },
                            { category: 'أخرى', value: 15 },
                        ],
                        xKey: 'category', yKey: 'value',
                    }, { padding: '24px', minHeight: '320px', borderRadius: '14px', background: '#2A1F12' }),
                    b('table', 'منتجات منخفضة', 3, {
                        title: 'منتجات تحت الحد الأدنى', pageSize: 10,
                        columns: [{ key: 'name', label: 'المنتج' }, { key: 'warehouse', label: 'المستودع' }, { key: 'current', label: 'الحالي' }, { key: 'minimum', label: 'الحد الأدنى' }, { key: 'status', label: 'الحالة' }],
                        sampleData: [
                            { name: 'ساعة ذكية X', warehouse: 'الرياض', current: 3, minimum: 10, status: 'منخفض' },
                            { name: 'سماعة لاسلكية', warehouse: 'جدة', current: 2, minimum: 15, status: 'منخفض' },
                            { name: 'شاحن سريع', warehouse: 'الدمام', current: 5, minimum: 20, status: 'منخفض' },
                        ],
                    }, { padding: '0', borderRadius: '14px' }),
                ],
            },
            {
                id: `page_inv_products_${pid}`, name: 'المنتجات', path: '/products', icon: 'Package',
                blocks: [
                    b('section-header', 'عنوان', 0, { title: 'قاعدة بيانات المنتجات', subtitle: 'جميع المنتجات مع تفاصيل المخزون' }),
                    b('table', 'جدول المنتجات', 1, {
                        title: 'جميع المنتجات', editable: true, allowExport: true, pageSize: 25,
                        columns: [{ key: 'sku', label: 'SKU' }, { key: 'name', label: 'الاسم' }, { key: 'category', label: 'الفئة' }, { key: 'warehouse', label: 'المستودع' }, { key: 'stock', label: 'المخزون' }, { key: 'price', label: 'السعر' }],
                        sampleData: [
                            { sku: 'EL-001', name: 'لابتوب برو', category: 'إلكترونيات', warehouse: 'الرياض', stock: 45, price: '₪ 3,500' },
                            { sku: 'EL-002', name: 'ماوس لاسلكي', category: 'إلكترونيات', warehouse: 'جدة', stock: 120, price: '₪ 149' },
                            { sku: 'CL-001', name: 'قميص قطني', category: 'ملابس', warehouse: 'الدمام', stock: 200, price: '₪ 89' },
                        ],
                    }, { padding: '0', borderRadius: '14px' }),
                ],
            },
            {
                id: `page_inv_warehouses_${pid}`, name: 'المستودعات', path: '/warehouses', icon: 'Building2',
                blocks: [
                    b('section-header', 'عنوان', 0, { title: 'المستودعات', subtitle: 'إدارة مواقع التخزين' }),
                    b('list', 'قائمة المستودعات', 1, {
                        items: [
                            { title: 'مستودع الرياض الرئيسي', subtitle: '120 منتج - 85% سعة' },
                            { title: 'مستودع جدة', subtitle: '89 منتج - 62% سعة' },
                            { title: 'مستودع الدمام', subtitle: '67 منتج - 45% سعة' },
                        ],
                    }, { padding: '24px' }),
                ],
            },
            {
                id: `page_inv_movements_${pid}`, name: 'الحركات', path: '/movements', icon: 'ArrowLeftRight',
                blocks: [
                    b('section-header', 'عنوان', 0, { title: 'حركات المخزون', subtitle: 'سجل الإضافات والسحوبات' }),
                    b('kanban', 'لوحة الحركات', 1, {
                        columns: ['وارد جديد', 'قيد المراجعة', 'تم الاستلام', 'صادر'],
                    }, { padding: '16px', minHeight: '400px' }),
                ],
            },
        ],
        dataSources: [],
        queries: [
            { id: `q_products_${pid}`, name: 'جلب المنتجات', dataSourceId: '', type: 'sql', sql: 'SELECT * FROM products ORDER BY name', variables: [], filters: [], runOnLoad: true },
            { id: `q_low_stock_${pid}`, name: 'منخفض المخزون', dataSourceId: '', type: 'sql', sql: 'SELECT * FROM products WHERE stock < minimum_stock', variables: [], filters: [], runOnLoad: true },
        ],
        workflows: [
            {
                id: `wf_low_stock_${pid}`, name: 'تنبيه منخفض المخزون', active: true,
                trigger: { type: 'record_updated', config: { table: 'products' } },
                steps: [
                    { id: `s1_inv_${pid}`, type: 'condition', config: { field: 'stock', operator: 'less_than', value: 'minimum_stock' } },
                    { id: `s2_inv_${pid}`, type: 'send_email', config: { to: 'manager@company.com', subject: 'تنبيه: مخزون منخفض', body: 'المنتج {{name}} وصل للحد الأدنى' } },
                ],
            },
        ],
        createdAt: now,
        updatedAt: now,
    };
}

// ═══════════════════════════════════════════════════════════════
// ═══ Analytics Dashboard Template ════════════════════════════
// ═══════════════════════════════════════════════════════════════
export function createAnalyticsTemplate(): Project {
    const now = new Date().toISOString();
    const pid = genId();

    return {
        id: pid,
        name: 'لوحة تحليلات',
        description: 'تقارير ورسوم بيانية متقدمة',
        icon: '📊',
        theme: {
            primaryColor: '#51CF66',
            accentColor: '#2ECC71',
            backgroundColor: '#0A1A0F',
            textColor: '#D5F5E3',
            fontFamily: 'IBM Plex Sans Arabic',
            borderRadius: '14px',
            direction: 'rtl',
        },
        pages: [
            {
                id: `page_analytics_dash_${pid}`, name: 'النظرة العامة', path: '/', icon: 'Home', isHomePage: true,
                blocks: [
                    b('section-header', 'العنوان', 0, { title: 'لوحة التحليلات', subtitle: 'مؤشرات الأداء الرئيسية والاتجاهات', alignment: 'center', size: 'large' },
                        { padding: '40px 24px', background: 'linear-gradient(135deg, #51CF6618, #2ECC7110)', borderRadius: '16px' }),
                    b('stats', 'KPIs', 1, {
                        columns: [
                            { label: 'نسبة النمو', value: '34%', change: '+8%', icon: '📈', color: '#51CF66' },
                            { label: 'معدل التحويل', value: '12.4%', change: '+2.1%', icon: '🎯', color: '#00B4D8' },
                            { label: 'متوسط القيمة', value: '₪ 342', change: '+15%', icon: '💵', color: '#FF9F43' },
                            { label: 'العملاء الجُدد', value: '892', change: '+124', icon: '👤', color: '#6C5CE7' },
                        ],
                    }),
                    b('chart', 'الإيرادات', 2, {
                        chartType: 'line',
                        title: 'الإيرادات السنوية',
                        data: [
                            { month: 'يناير', revenue: 45000 }, { month: 'فبراير', revenue: 52000 },
                            { month: 'مارس', revenue: 48000 }, { month: 'أبريل', revenue: 61000 },
                            { month: 'مايو', revenue: 58000 }, { month: 'يونيو', revenue: 72000 },
                        ],
                        xKey: 'month', yKey: 'revenue',
                    }, { padding: '24px', minHeight: '300px', borderRadius: '14px', background: '#132218' }),
                    b('chart', 'المصادر', 3, {
                        chartType: 'bar',
                        title: 'الزوار حسب المصدر',
                        data: [
                            { source: 'بحث جوجل', visitors: 3500 },
                            { source: 'سوشيال ميديا', visitors: 2800 },
                            { source: 'بريد إلكتروني', visitors: 1200 },
                            { source: 'إحالة مباشرة', visitors: 2100 },
                        ],
                        xKey: 'source', yKey: 'visitors',
                    }, { padding: '24px', minHeight: '280px', borderRadius: '14px', background: '#132218' }),
                ],
            },
            {
                id: `page_analytics_reports_${pid}`, name: 'التقارير', path: '/reports', icon: 'FileText',
                blocks: [
                    b('section-header', 'عنوان', 0, { title: 'التقارير التفصيلية', subtitle: 'تقارير قابلة للتصدير' }),
                    b('table', 'تقرير الأداء', 1, {
                        title: 'الأداء الشهري', allowExport: true, pageSize: 20,
                        columns: [{ key: 'month', label: 'الشهر' }, { key: 'revenue', label: 'الإيرادات' }, { key: 'orders', label: 'الطلبات' }, { key: 'visitors', label: 'الزوار' }, { key: 'conversion', label: 'التحويل' }],
                        sampleData: [
                            { month: 'يناير 2024', revenue: '₪ 45,000', orders: 320, visitors: 8500, conversion: '3.8%' },
                            { month: 'فبراير 2024', revenue: '₪ 52,000', orders: 380, visitors: 9200, conversion: '4.1%' },
                            { month: 'مارس 2024', revenue: '₪ 48,000', orders: 350, visitors: 8800, conversion: '4.0%' },
                        ],
                    }, { padding: '0', borderRadius: '14px' }),
                ],
            },
            {
                id: `page_analytics_funnels_${pid}`, name: 'مسارات التحويل', path: '/funnels', icon: 'GitBranch',
                blocks: [
                    b('section-header', 'عنوان', 0, { title: 'مسارات التحويل', subtitle: 'تحليل قمع المبيعات' }),
                    b('stats', 'المراحل', 1, {
                        columns: [
                            { label: 'زيارات الموقع', value: '12,450', change: '100%', icon: '👁️', color: '#6C5CE7' },
                            { label: 'إضافة للسلة', value: '3,821', change: '30.7%', icon: '🛒', color: '#00B4D8' },
                            { label: 'بدء الدفع', value: '1,247', change: '10%', icon: '💳', color: '#FF9F43' },
                            { label: 'إتمام الشراء', value: '892', change: '7.2%', icon: '✅', color: '#51CF66' },
                        ],
                    }),
                ],
            },
        ],
        dataSources: [],
        queries: [
            { id: `q_kpi_${pid}`, name: 'مؤشرات الأداء', dataSourceId: '', type: 'sql', sql: 'SELECT * FROM kpi_summary', variables: [], filters: [], runOnLoad: true },
            { id: `q_revenue_${pid}`, name: 'تحليل الإيرادات', dataSourceId: '', type: 'sql', sql: 'SELECT month, revenue FROM revenue_by_month ORDER BY month', variables: [], filters: [], runOnLoad: true },
        ],
        workflows: [],
        createdAt: now,
        updatedAt: now,
    };
}

// ═══════════════════════════════════════════════════════════════
// ═══ Blog Template ═══════════════════════════════════════════
// ═══════════════════════════════════════════════════════════════
export function createBlogTemplate(): Project {
    const now = new Date().toISOString();
    const pid = genId();

    return {
        id: pid,
        name: 'مدونة',
        description: 'منصة نشر المحتوى والمقالات',
        icon: '✍️',
        theme: {
            primaryColor: '#A855F7',
            accentColor: '#C084FC',
            backgroundColor: '#180A28',
            textColor: '#F3E8FF',
            fontFamily: 'IBM Plex Sans Arabic',
            borderRadius: '16px',
            direction: 'rtl',
        },
        pages: [
            {
                id: `page_blog_home_${pid}`, name: 'الرئيسية', path: '/', icon: 'Home', isHomePage: true,
                blocks: [
                    b('hero', 'بطل المدونة', 0, {
                        title: 'مدونة تقنية',
                        subtitle: 'مقالات وأخبار في عالم التقنية والبرمجة',
                        ctaText: 'استعرض المقالات',
                        backgroundImage: '',
                    }, { padding: '100px 24px', textAlign: 'center', minHeight: '400px' }),
                    b('features', 'التصنيفات', 1, {
                        items: [
                            { icon: '💻', title: 'برمجة', description: 'تطوير البرمجيات وأفضل الممارسات' },
                            { icon: '🤖', title: 'ذكاء اصطناعي', description: 'آخر التطورات في عالم AI' },
                            { icon: '☁️', title: 'السحابة', description: 'حلول السحابة والبنية التحتية' },
                            { icon: '🔒', title: 'أمن', description: 'الأمن السيبراني وحماية البيانات' },
                        ],
                        columns: 4,
                    }, { padding: '48px 24px' }),
                    b('list', 'أحدث المقالات', 2, {
                        items: [
                            { title: 'مقدمة في React 19', desc: 'ما الجديد في الإصدار الأخير من React' },
                            { title: 'أفضل ممارسات PostgreSQL', desc: 'نصائح لتحسين أداء قاعدة البيانات' },
                            { title: 'فهم WebSockets', desc: 'دليل شامل للتواصل الفوري' },
                        ],
                    }, { padding: '24px' }),
                ],
            },
            {
                id: `page_blog_articles_${pid}`, name: 'المقالات', path: '/articles', icon: 'FileText',
                blocks: [
                    b('section-header', 'عنوان', 0, { title: 'جميع المقالات', subtitle: 'تصفح محتوانا الكامل' }),
                    b('table', 'جدول المقالات', 1, {
                        title: 'المقالات المنشورة', editable: true, pageSize: 15,
                        columns: [{ key: 'title', label: 'العنوان' }, { key: 'category', label: 'التصنيف' }, { key: 'author', label: 'الكاتب' }, { key: 'date', label: 'التاريخ' }, { key: 'status', label: 'الحالة' }],
                        sampleData: [
                            { title: 'بناء APIs RESTful', category: 'برمجة', author: 'أحمد محمد', date: '2024-03-15', status: 'منشور' },
                            { title: 'تعلم TypeScript', category: 'برمجة', author: 'سارة علي', date: '2024-03-10', status: 'منشور' },
                            { title: 'Docker للمبتدئين', category: 'سحابة', author: 'خالد يوسف', date: '2024-03-05', status: 'مسودة' },
                        ],
                    }, { padding: '0', borderRadius: '14px' }),
                ],
            },
            {
                id: `page_blog_new_${pid}`, name: 'مقال جديد', path: '/new-article', icon: 'PenTool',
                blocks: [
                    b('section-header', 'عنوان', 0, { title: 'كتابة مقال جديد', subtitle: 'أنشئ محتوى جذاب' }),
                    b('form', 'نموذج المقال', 1, {
                        formId: 'article_form',
                        fields: [
                            { name: 'title', label: 'عنوان المقال', type: 'text', required: true, placeholder: 'أدخل عنواناً جذاباً' },
                            { name: 'category', label: 'التصنيف', type: 'select', options: ['برمجة', 'ذكاء اصطناعي', 'سحابة', 'أمن', 'أخرى'] },
                            { name: 'content', label: 'المحتوى', type: 'textarea', required: true, placeholder: 'اكتب محتوى المقال هنا...' },
                            { name: 'tags', label: 'الوسوم', type: 'text', placeholder: 'react, nodejs, api' },
                        ],
                        submitLabel: 'نشر المقال',
                    }, { padding: '28px', borderRadius: '16px', background: '#241236', maxWidth: '800px' }),
                ],
            },
            {
                id: `page_blog_settings_${pid}`, name: 'إعدادات', path: '/settings', icon: 'Settings',
                blocks: [
                    b('section-header', 'عنوان', 0, { title: 'إعدادات المدونة', subtitle: 'تخصيص إعدادات النشر' }),
                    b('form', 'إعدادات عامة', 1, {
                        formId: 'blog_settings',
                        fields: [
                            { name: 'blog_name', label: 'اسم المدونة', type: 'text', defaultValue: 'مدونة تقنية' },
                            { name: 'description', label: 'الوصف', type: 'textarea', defaultValue: 'مدونة متخصصة في التقنية' },
                            { name: 'comments', label: 'التعليقات', type: 'select', options: ['مفعلة', 'معطلة', 'تتطلب موافقة'] },
                        ],
                        submitLabel: 'حفظ الإعدادات',
                    }, { padding: '28px', borderRadius: '16px', background: '#241236', maxWidth: '600px' }),
                ],
            },
        ],
        dataSources: [],
        queries: [
            { id: `q_articles_${pid}`, name: 'جلب المقالات', dataSourceId: '', type: 'sql', sql: 'SELECT * FROM articles ORDER BY created_at DESC', variables: [], filters: [], runOnLoad: true },
        ],
        workflows: [],
        createdAt: now,
        updatedAt: now,
    };
}
