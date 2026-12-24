import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../services/api';

export interface TeamMember {
  id: string;
  initials: string;
  name: string;
  email: string;
  role: 'Owner' | 'Manager' | 'Attendant';
  status: 'Active' | 'Inactive';
  lastActive: string;
}

export function useTeamMembers() {
  return useQuery({
    queryKey: ['team-members'],
    queryFn: async () => {
      const { data } = await api.get('/api/team/members');
      return data.members as TeamMember[];
    },
  });
}

export function useUpdatePermissions() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ memberId, permissions }: { memberId: string; permissions: any }) => {
      const { data } = await api.put(`/api/team/members/${memberId}/permissions`, { permissions });
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['team-members'] });
    },
  });
}