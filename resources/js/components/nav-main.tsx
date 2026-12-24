import { SidebarGroup, SidebarGroupLabel, SidebarMenu, SidebarMenuBadge, SidebarMenuButton, SidebarMenuItem } from '@/components/ui/sidebar';
import { type NavGroup } from '@/types';
import { Link, usePage } from '@inertiajs/react';

export function NavMain({ groups }: { groups: NavGroup[] }) {
    const page = usePage();
    const path = page.url.split('?')[0];
    const isActive = (url: string) => {
        const p = new URL(url, window.location.origin).pathname;
        return p === '/admin' ? path === '/admin' : path === p || path.startsWith(p + '/');
    };

    return (
        <>
            {groups.map((group) => (
                <SidebarGroup key={group.title} className="px-2 py-1">
                    <SidebarGroupLabel className="text-[0.65rem] tracking-[0.2em] text-taupe uppercase">{group.title}</SidebarGroupLabel>
                    <SidebarMenu>
                        {group.items.map((item) => (
                            <SidebarMenuItem key={item.title}>
                                <SidebarMenuButton asChild isActive={item.isActive ?? isActive(item.url)} tooltip={item.title} className="data-[active=true]:bg-cream data-[active=true]:font-medium data-[active=true]:text-ink">
                                    <Link href={item.url} prefetch>
                                        {item.icon && <item.icon className="text-gold-deep" />}
                                        <span>{item.title}</span>
                                    </Link>
                                </SidebarMenuButton>
                                {!!item.badge && <SidebarMenuBadge className="rounded-full bg-gold/15 text-[0.7rem] text-gold-deep">{item.badge}</SidebarMenuBadge>}
                            </SidebarMenuItem>
                        ))}
                    </SidebarMenu>
                </SidebarGroup>
            ))}
        </>
    );
}
