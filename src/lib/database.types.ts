
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "assignments": {
                  Row: {
                    "ends_on": string | null,"id": string,"routine_id": string,"starts_on": string,"student_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "ends_on"?: string | null,"id"?: string,"routine_id": string,"starts_on"?: string,"student_id": string
                  }
                  Update: {
                    "ends_on"?: string | null,"id"?: string,"routine_id"?: string,"starts_on"?: string,"student_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "assignments_routine_id_fkey"
      columns: ["routine_id"]
isOneToOne: false
      referencedRelation: "routines"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "assignments_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students"
      referencedColumns: ["profile_id"]
    }
                  ]
                },"consents": {
                  Row: {
                    "granted_at": string,"guardian_name": string | null,"id": string,"recorded_by": string | null,"revoked_at": string | null,"student_id": string,"text_version": string,"type": Database["public"]['Enums']["consent_type"]
                  }
                  ComputedFields: never
                  Insert: {
                    "granted_at"?: string,"guardian_name"?: string | null,"id"?: string,"recorded_by"?: string | null,"revoked_at"?: string | null,"student_id": string,"text_version": string,"type": Database["public"]['Enums']["consent_type"]
                  }
                  Update: {
                    "granted_at"?: string,"guardian_name"?: string | null,"id"?: string,"recorded_by"?: string | null,"revoked_at"?: string | null,"student_id"?: string,"text_version"?: string,"type"?: Database["public"]['Enums']["consent_type"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "consents_recorded_by_fkey"
      columns: ["recorded_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "consents_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students"
      referencedColumns: ["profile_id"]
    }
                  ]
                },"exercises": {
                  Row: {
                    "id": string,"instructions": string | null,"name": string,"trainer_id": string,"video_url": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"instructions"?: string | null,"name": string,"trainer_id"?: string,"video_url"?: string | null
                  }
                  Update: {
                    "id"?: string,"instructions"?: string | null,"name"?: string,"trainer_id"?: string,"video_url"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "exercises_trainer_id_fkey"
      columns: ["trainer_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"habit_logs": {
                  Row: {
                    "done_on": string,"habit_id": string,"student_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "done_on"?: string,"habit_id": string,"student_id"?: string
                  }
                  Update: {
                    "done_on"?: string,"habit_id"?: string,"student_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "habit_logs_habit_id_fkey"
      columns: ["habit_id"]
isOneToOne: false
      referencedRelation: "habits"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "habit_logs_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students"
      referencedColumns: ["profile_id"]
    }
                  ]
                },"habits": {
                  Row: {
                    "archived": boolean,"id": string,"name": string,"position": number,"trainer_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "archived"?: boolean,"id"?: string,"name": string,"position"?: number,"trainer_id"?: string
                  }
                  Update: {
                    "archived"?: boolean,"id"?: string,"name"?: string,"position"?: number,"trainer_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "habits_trainer_id_fkey"
      columns: ["trainer_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"invitations": {
                  Row: {
                    "accepted_at": string | null,"birth_date": string | null,"created_at": string,"email": string,"full_name": string,"id": string,"role": Database["public"]['Enums']["user_role"],"trainer_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "accepted_at"?: string | null,"birth_date"?: string | null,"created_at"?: string,"email": string,"full_name"?: string,"id"?: string,"role"?: Database["public"]['Enums']["user_role"],"trainer_id"?: string | null
                  }
                  Update: {
                    "accepted_at"?: string | null,"birth_date"?: string | null,"created_at"?: string,"email"?: string,"full_name"?: string,"id"?: string,"role"?: Database["public"]['Enums']["user_role"],"trainer_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "invitations_trainer_id_fkey"
      columns: ["trainer_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"measurements": {
                  Row: {
                    "id": string,"measured_on": string,"pushups": number | null,"student_id": string,"waist_cm": number | null,"weight_kg": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"measured_on"?: string,"pushups"?: number | null,"student_id"?: string,"waist_cm"?: number | null,"weight_kg"?: number | null
                  }
                  Update: {
                    "id"?: string,"measured_on"?: string,"pushups"?: number | null,"student_id"?: string,"waist_cm"?: number | null,"weight_kg"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "measurements_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students"
      referencedColumns: ["profile_id"]
    }
                  ]
                },"medical_clearances": {
                  Row: {
                    "cleared_on": string,"created_at": string,"id": string,"note": string | null,"recorded_by": string | null,"student_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cleared_on"?: string,"created_at"?: string,"id"?: string,"note"?: string | null,"recorded_by"?: string | null,"student_id": string
                  }
                  Update: {
                    "cleared_on"?: string,"created_at"?: string,"id"?: string,"note"?: string | null,"recorded_by"?: string | null,"student_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "medical_clearances_recorded_by_fkey"
      columns: ["recorded_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "medical_clearances_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students"
      referencedColumns: ["profile_id"]
    }
                  ]
                },"photos": {
                  Row: {
                    "id": string,"storage_path": string,"student_id": string,"taken_on": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"storage_path": string,"student_id"?: string,"taken_on"?: string
                  }
                  Update: {
                    "id"?: string,"storage_path"?: string,"student_id"?: string,"taken_on"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "photos_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students"
      referencedColumns: ["profile_id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"full_name": string,"id": string,"role": Database["public"]['Enums']["user_role"]
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"full_name"?: string,"id": string,"role": Database["public"]['Enums']["user_role"]
                  }
                  Update: {
                    "created_at"?: string,"full_name"?: string,"id"?: string,"role"?: Database["public"]['Enums']["user_role"]
                  }
                  Relationships: [
                    
                  ]
                },"push_subscriptions": {
                  Row: {
                    "auth": string,"created_at": string,"endpoint": string,"id": string,"p256dh": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "auth": string,"created_at"?: string,"endpoint": string,"id"?: string,"p256dh": string,"user_id"?: string
                  }
                  Update: {
                    "auth"?: string,"created_at"?: string,"endpoint"?: string,"id"?: string,"p256dh"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "push_subscriptions_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"reminders": {
                  Row: {
                    "at": string,"body": string,"enabled": boolean,"id": string,"kind": string,"last_sent_on": string | null,"title": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "at": string,"body": string,"enabled"?: boolean,"id"?: string,"kind": string,"last_sent_on"?: string | null,"title": string,"user_id"?: string
                  }
                  Update: {
                    "at"?: string,"body"?: string,"enabled"?: boolean,"id"?: string,"kind"?: string,"last_sent_on"?: string | null,"title"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "reminders_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"routine_exercises": {
                  Row: {
                    "exercise_id": string,"id": string,"load": string | null,"note": string | null,"per_side": boolean,"position": number,"reps": number | null,"routine_id": string,"seconds": number | null,"sets": number
                  }
                  ComputedFields: never
                  Insert: {
                    "exercise_id": string,"id"?: string,"load"?: string | null,"note"?: string | null,"per_side"?: boolean,"position": number,"reps"?: number | null,"routine_id": string,"seconds"?: number | null,"sets"?: number
                  }
                  Update: {
                    "exercise_id"?: string,"id"?: string,"load"?: string | null,"note"?: string | null,"per_side"?: boolean,"position"?: number,"reps"?: number | null,"routine_id"?: string,"seconds"?: number | null,"sets"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "routine_exercises_exercise_id_fkey"
      columns: ["exercise_id"]
isOneToOne: false
      referencedRelation: "exercises"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "routine_exercises_routine_id_fkey"
      columns: ["routine_id"]
isOneToOne: false
      referencedRelation: "routines"
      referencedColumns: ["id"]
    }
                  ]
                },"routines": {
                  Row: {
                    "circuit": boolean,"created_at": string,"description": string | null,"duration": string | null,"id": string,"intensity": number | null,"moment": string | null,"name": string,"rest_seconds": number | null,"status": Database["public"]['Enums']["routine_status"],"switch_seconds": number | null,"trainer_id": string,"warmup": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "circuit"?: boolean,"created_at"?: string,"description"?: string | null,"duration"?: string | null,"id"?: string,"intensity"?: number | null,"moment"?: string | null,"name": string,"rest_seconds"?: number | null,"status"?: Database["public"]['Enums']["routine_status"],"switch_seconds"?: number | null,"trainer_id"?: string,"warmup"?: string | null
                  }
                  Update: {
                    "circuit"?: boolean,"created_at"?: string,"description"?: string | null,"duration"?: string | null,"id"?: string,"intensity"?: number | null,"moment"?: string | null,"name"?: string,"rest_seconds"?: number | null,"status"?: Database["public"]['Enums']["routine_status"],"switch_seconds"?: number | null,"trainer_id"?: string,"warmup"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "routines_trainer_id_fkey"
      columns: ["trainer_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"set_logs": {
                  Row: {
                    "done_at": string,"exercise_name": string,"id": string,"routine_exercise_id": string | null,"session_id": string,"set_number": number,"target_reps": number | null,"target_seconds": number | null,"weight_kg": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "done_at"?: string,"exercise_name": string,"id"?: string,"routine_exercise_id"?: string | null,"session_id": string,"set_number": number,"target_reps"?: number | null,"target_seconds"?: number | null,"weight_kg"?: number | null
                  }
                  Update: {
                    "done_at"?: string,"exercise_name"?: string,"id"?: string,"routine_exercise_id"?: string | null,"session_id"?: string,"set_number"?: number,"target_reps"?: number | null,"target_seconds"?: number | null,"weight_kg"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "set_logs_routine_exercise_id_fkey"
      columns: ["routine_exercise_id"]
isOneToOne: false
      referencedRelation: "routine_exercises"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "set_logs_session_id_fkey"
      columns: ["session_id"]
isOneToOne: false
      referencedRelation: "workout_sessions"
      referencedColumns: ["id"]
    }
                  ]
                },"student_health": {
                  Row: {
                    "clothing_size": string | null,"goal": string | null,"habits": string | null,"health_conditions": string | null,"height_cm": number | null,"student_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "clothing_size"?: string | null,"goal"?: string | null,"habits"?: string | null,"health_conditions"?: string | null,"height_cm"?: number | null,"student_id": string
                  }
                  Update: {
                    "clothing_size"?: string | null,"goal"?: string | null,"habits"?: string | null,"health_conditions"?: string | null,"height_cm"?: number | null,"student_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "student_health_student_id_fkey"
      columns: ["student_id"]
isOneToOne: true
      referencedRelation: "students"
      referencedColumns: ["profile_id"]
    }
                  ]
                },"students": {
                  Row: {
                    "birth_date": string,"clearance_pending": boolean,"profile_id": string,"trainer_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "birth_date": string,"clearance_pending"?: boolean,"profile_id": string,"trainer_id": string
                  }
                  Update: {
                    "birth_date"?: string,"clearance_pending"?: boolean,"profile_id"?: string,"trainer_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "students_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "students_trainer_id_fkey"
      columns: ["trainer_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"water_logs": {
                  Row: {
                    "glasses": number,"logged_on": string,"student_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "glasses": number,"logged_on"?: string,"student_id"?: string
                  }
                  Update: {
                    "glasses"?: number,"logged_on"?: string,"student_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "water_logs_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students"
      referencedColumns: ["profile_id"]
    }
                  ]
                },"workout_sessions": {
                  Row: {
                    "id": string,"mood": Database["public"]['Enums']["mood"] | null,"performed_on": string,"routine_id": string | null,"routine_name": string,"student_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"mood"?: Database["public"]['Enums']["mood"] | null,"performed_on"?: string,"routine_id"?: string | null,"routine_name": string,"student_id"?: string
                  }
                  Update: {
                    "id"?: string,"mood"?: Database["public"]['Enums']["mood"] | null,"performed_on"?: string,"routine_id"?: string | null,"routine_name"?: string,"student_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "workout_sessions_routine_id_fkey"
      columns: ["routine_id"]
isOneToOne: false
      referencedRelation: "routines"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "workout_sessions_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "students"
      referencedColumns: ["profile_id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "save_routine":
{ Args: { "p_circuit"?: boolean,"p_description": string,"p_duration"?: string,"p_intensity"?: number,"p_items": Json,"p_name": string,"p_rest_seconds"?: number,"p_routine_id": string,"p_switch_seconds"?: number,"p_warmup"?: string }; Returns: undefined
                           }
          }
          Enums: {
            "consent_type": "health_data"|"photos"|"guardian"|"ai_photos","mood": "tired"|"good"|"energized","routine_status": "draft"|"published"|"archived","user_role": "trainer"|"student"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "consent_type": ["health_data", "photos", "guardian", "ai_photos"],"mood": ["tired", "good", "energized"],"routine_status": ["draft", "published", "archived"],"user_role": ["trainer", "student"]
          }
        }
} as const
