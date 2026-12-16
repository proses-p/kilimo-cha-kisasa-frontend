import AIChat from '../components/AI/AIChat';
import DashboardLayout from '../components/DashboardLayout';

export default function AIAssistant() {
    return <DashboardLayout
        breadcrumb="AI Assistant"
        activeAction="assistant"
        shellClassName="ai-chat-dashboard-shell"
        mainClassName="ai-chat-dashboard-main"
        contentClassName="ai-chat-dashboard-content"
    >
        {({ openSidebar }) => <AIChat onOpenNavigation={openSidebar} />}
    </DashboardLayout>;
}
