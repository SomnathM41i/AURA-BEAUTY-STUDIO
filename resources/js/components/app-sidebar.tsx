import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem } from '@/components/ui/sidebar';
import { type NavGroup, type SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import { CalendarDays, CalendarRange, ExternalLink, Images, LayoutDashboard, MessageCircle, Scissors, Settings2, Tag, UserCog, Users } from 'lucide-react';
import AppLogo from './app-logo';

export function AppSidebar() {
    const { adminCounts } = usePage<SharedData>().props;

    const groups: NavGroup[] = [
        {
            title: 'Salon',
            items: [
                { title: 'Dashboard', url: route('dashboard'), icon: LayoutDashboard },
                { title: 'Appointments', url: route('admin.appointments.index'), icon: CalendarDays, badge: adminCounts?.pending },
                { title: 'Calendar', url: route('admin.appointments.calendar'), icon: CalendarRange },
                { title: 'Customers', url: route('admin.customers.index'), icon: Users },
            ],
        },
        {
            title: 'Catalogue',
            items: [
                { title: 'Services & Prices', url: route('admin.services.index'), icon: Scissors },
                { title: 'Promotions', url: route('admin.promotions.index'), icon: Tag },
                { title: 'Gallery', url: route('admin.gallery.index'), icon: Images },
            ],
        },
        {
            title: 'Messaging',
            items: [{ title: 'WhatsApp', url: route('admin.whatsapp.index'), icon: MessageCircle, badge: adminCounts?.outbox }],
        },
        {
            title: 'Settings',
            items: [
                { title: 'Business settings', url: route('admin.settings.edit'), icon: Settings2 },
                { title: 'My account', url: route('profile.edit'), icon: UserCog },
            ],
        },
    ];

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href={route('dashboard')} prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <NavMain groups={groups} />
            </SidebarContent>

            <SidebarFooter>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton asChild tooltip="View website">
                            <a href={route('home')} target="_blank" rel="noopener">
                                <ExternalLink className="text-gold-deep" />
                                <span>View website</span>
                            </a>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
