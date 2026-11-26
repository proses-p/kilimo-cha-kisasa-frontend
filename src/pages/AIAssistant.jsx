import AIChat from '../components/AI/AIChat';
import DashboardLayout from '../components/DashboardLayout';

export default function AIAssistant() {
    return <DashboardLayout breadcrumb="AI Assistant" activeAction="assistant">
        <AIChat />
    </DashboardLayout>;
}
