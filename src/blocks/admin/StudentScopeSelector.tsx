
import { useEffect, useEffectEvent, useMemo, useState } from "react";
import { Check, ChevronsUpDown, LoaderCircle, Search } from "lucide-react";

import { departmentsApi, type Department } from "@/api/departments-api";
import {
    academicYearsApi,
    type AcademicYear,
} from "@/api/academic-years-api";
import { sectionsApi, type Section } from "@/api/sections-api";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";

interface StudentScopeSelectorProps {
    departmentIds: number[];
    academicYearIds: number[];
    sectionIds: number[];
    onDepartmentChange: (ids: number[]) => void;
    onAcademicYearChange: (ids: number[]) => void;
    onSectionChange: (ids: number[]) => void;
}

type Option = {
    id: number;
    label: string;
    description?: string;
};

interface MultiSelectProps {
    label: string;
    placeholder: string;
    options: Option[];
    selectedIds: number[];
    onChange: (ids: number[]) => void;
    disabled?: boolean;
    loading?: boolean;
    required?: boolean;
}

function MultiSelect({
    label,
    placeholder,
    options,
    selectedIds,
    onChange,
    disabled = false,
    loading = false,
    required = false,
}: MultiSelectProps) {
    const [open, setOpen] = useState(false);
    const [search, setSearch] = useState("");

    const filteredOptions = useMemo(() => {
        const term = search.trim().toLowerCase();

        if (!term) return options;

        return options.filter(
            (option) =>
                option.label.toLowerCase().includes(term) ||
                option.description?.toLowerCase().includes(term),
        );
    }, [options, search]);

    const selectedOptions = options.filter((option) =>
        selectedIds.includes(option.id),
    );

    function toggle(id: number, checked: boolean) {
        if (checked) {
            if (!selectedIds.includes(id)) {
                onChange([...selectedIds, id]);
            }
            return;
        }

        onChange(selectedIds.filter((selectedId) => selectedId !== id));
    }

    return (
        <div className="min-w-0 space-y-2">
            <Label>
                {label}
                {required && (
                    <span className="ml-1 text-destructive">*</span>
                )}
            </Label>

            <Popover
                open={open && !disabled && !loading}
                onOpenChange={setOpen}
            >
                <PopoverTrigger>
                    <Button
                        type="button"
                        variant="outline"
                        disabled={disabled || loading}
                        aria-expanded={open}
                        className="h-auto min-h-11 w-full justify-between gap-3 px-3 py-2 text-left font-normal"
                    >
                        <span className="min-w-0 flex-1">
                            {loading ? (
                                <span className="flex items-center gap-2 text-muted-foreground">
                                    <LoaderCircle className="h-4 w-4 animate-spin" />
                                    Loading options...
                                </span>
                            ) : selectedOptions.length > 0 ? (
                                <span className="flex flex-wrap gap-1.5">
                                    {selectedOptions.map((option) => (
                                        <span
                                            key={option.id}
                                            className="rounded-md bg-primary/10 px-2 py-1 text-xs text-primary"
                                        >
                                            {option.label}
                                        </span>
                                    ))}
                                </span>
                            ) : (
                                <span className="text-muted-foreground">
                                    {placeholder}
                                </span>
                            )}
                        </span>

                        <ChevronsUpDown className="h-4 w-4 shrink-0 text-muted-foreground" />
                    </Button>
                </PopoverTrigger>

                <PopoverContent
                    align="start"
                    side="bottom"
                    sideOffset={4}
                    className="z-100 w-(--radix-popover-trigger-width) min-w-60 max-w-[calc(100vw-2rem)] p-2"
                >
                    <div className="relative mb-2">
                        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                        <Input
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder={`Search ${label.toLowerCase()}...`}
                            className="pl-9"
                        />
                    </div>

                    <div className="max-h-56 space-y-1 overflow-y-auto overscroll-contain">
                        {filteredOptions.length === 0 ? (
                            <p className="px-3 py-6 text-center text-sm text-muted-foreground">
                                {options.length === 0
                                    ? "No options available."
                                    : "No matching results."}
                            </p>
                        ) : (
                            filteredOptions.map((option) => {
                                const checked = selectedIds.includes(option.id);

                                return (
                                    <label
                                        key={option.id}
                                        className="flex cursor-pointer items-center gap-3 rounded-md px-3 py-2.5 hover:bg-accent"
                                    >
                                        <Checkbox
                                            checked={checked}
                                            onCheckedChange={(value) =>
                                                toggle(option.id, value === true)
                                            }
                                        />

                                        <span className="min-w-0 flex-1">
                                            <span className="block text-sm font-medium">
                                                {option.label}
                                            </span>

                                            {option.description && (
                                                <span className="block text-xs text-muted-foreground">
                                                    {option.description}
                                                </span>
                                            )}
                                        </span>

                                        {checked && (
                                            <Check className="h-4 w-4 shrink-0 text-primary" />
                                        )}
                                    </label>
                                );
                            })
                        )}
                    </div>

                    <div className="mt-2 flex items-center justify-between border-t pt-2">
                        <span className="text-xs text-muted-foreground">
                            {selectedIds.length} selected
                        </span>

                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setOpen(false)}
                        >
                            Done
                        </Button>
                    </div>
                </PopoverContent>
            </Popover>

            {selectedIds.length > 0 && (
                <button
                    type="button"
                    onClick={() => onChange([])}
                    className="text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground"
                >
                    Clear selection
                </button>
            )}
        </div>
    );
}

export default function StudentScopeSelector({
    departmentIds,
    academicYearIds,
    sectionIds,
    onDepartmentChange,
    onAcademicYearChange,
    onSectionChange,
}: StudentScopeSelectorProps) {
    const [departments, setDepartments] = useState<Department[]>([]);
    const [academicYears, setAcademicYears] = useState<AcademicYear[]>([]);
    const [sections, setSections] = useState<Section[]>([]);

    const [loadingDepartments, setLoadingDepartments] = useState(true);
    const [loadingYears, setLoadingYears] = useState(false);
    const [loadingSections, setLoadingSections] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Reconcile the latest selection after the network lookup without
    // refetching the same options every time a selection changes.
    const pruneYears = useEffectEvent((nextYears: AcademicYear[]) => {
        const validYearIds = new Set(
                    nextYears.map((year) => year.id),
                );

                const nextYearIds = academicYearIds.filter((id) =>
                    validYearIds.has(id),
                );

                if (nextYearIds.length !== academicYearIds.length) {
                    onAcademicYearChange(nextYearIds);

                    const validSectionIds = new Set(
                        sections
                            .filter((section) =>
                                nextYearIds.includes(section.academic_year_id),
                            )
                            .map((section) => section.id),
                    );

                    onSectionChange(
                        sectionIds.filter((id) => validSectionIds.has(id)),
                    );
                }
    });
    const pruneSections = useEffectEvent((nextSections: Section[]) => {
                const validSectionIds = new Set(
                    nextSections.map((section) => section.id),
                );

                const nextSectionIds = sectionIds.filter((id) =>
                    validSectionIds.has(id),
                );

                if (nextSectionIds.length !== sectionIds.length) {
                    onSectionChange(nextSectionIds);
                }
    });

    // Load departments once.
    useEffect(() => {
        let active = true;

        async function loadDepartments() {
            setLoadingDepartments(true);

            try {
                const result = await departmentsApi.list();

                if (active) {
                    setDepartments(result);
                }
            } catch (err) {
                if (active) {
                    setError(
                        err instanceof Error
                            ? err.message
                            : "Failed to load departments.",
                    );
                }
            } finally {
                if (active) {
                    setLoadingDepartments(false);
                }
            }
        }

        void loadDepartments();

        return () => {
            active = false;
        };
    }, []);

    // Load academic years belonging to selected departments.
    useEffect(() => {
        let active = true;

        async function loadAcademicYears() {
            if (departmentIds.length === 0) {
                setAcademicYears([]);
                setLoadingYears(false);
                return;
            }

            setLoadingYears(true);
            setError(null);

            try {
                const results = await Promise.all(
                    departmentIds.map((id) => academicYearsApi.list("", id)),
                );

                if (!active) return;

                const uniqueYears = new Map<number, AcademicYear>();

                results.flat().forEach((year) => {
                    uniqueYears.set(year.id, year);
                });

                const nextYears = [...uniqueYears.values()];

                setAcademicYears(nextYears);

                pruneYears(nextYears);
            } catch (err) {
                if (active) {
                    setAcademicYears([]);
                    setError(
                        err instanceof Error
                            ? err.message
                            : "Failed to load academic years.",
                    );
                }
            } finally {
                if (active) {
                    setLoadingYears(false);
                }
            }
        }

        void loadAcademicYears();

        return () => {
            active = false;
        };
    }, [departmentIds]);

    // Load sections belonging to selected academic years.
    useEffect(() => {
        let active = true;

        async function loadSections() {
            if (academicYearIds.length === 0) {
                setSections([]);
                setLoadingSections(false);
                return;
            }

            setLoadingSections(true);
            setError(null);

            try {
                const results = await Promise.all(
                    academicYearIds.map((id) => sectionsApi.list("", id)),
                );

                if (!active) return;

                const uniqueSections = new Map<number, Section>();

                results.flat().forEach((section) => {
                    uniqueSections.set(section.id, section);
                });

                const nextSections = [...uniqueSections.values()];

                setSections(nextSections);

                pruneSections(nextSections);
            } catch (err) {
                if (active) {
                    setSections([]);
                    setError(
                        err instanceof Error
                            ? err.message
                            : "Failed to load sections.",
                    );
                }
            } finally {
                if (active) {
                    setLoadingSections(false);
                }
            }
        }

        void loadSections();

        return () => {
            active = false;
        };
    }, [academicYearIds]);

    const departmentOptions: Option[] = departments.map((department) => ({
        id: department.id,
        label: department.name,
        description: department.code,
    }));

    const yearOptions: Option[] = academicYears.map((year) => ({
        id: year.id,
        label: year.name,
        description:
            year.department?.name ??
            departments.find(
                (department) => department.id === year.department_id,
            )?.name,
    }));

    const sectionOptions: Option[] = sections.map((section) => ({
        id: section.id,
        label: section.name,
        description:
            section.academic_year?.name ??
            academicYears.find(
                (year) => year.id === section.academic_year_id,
            )?.name,
    }));

    function changeDepartments(ids: number[]) {
        onDepartmentChange(ids);

        const validYearIds = new Set(
            academicYears
                .filter((year) => ids.includes(year.department_id))
                .map((year) => year.id),
        );

        const nextYearIds = academicYearIds.filter((id) =>
            validYearIds.has(id),
        );

        onAcademicYearChange(nextYearIds);

        const validSectionIds = new Set(
            sections
                .filter((section) =>
                    nextYearIds.includes(section.academic_year_id),
                )
                .map((section) => section.id),
        );

        onSectionChange(
            sectionIds.filter((id) => validSectionIds.has(id)),
        );
    }

    function changeAcademicYears(ids: number[]) {
        onAcademicYearChange(ids);

        const validSectionIds = new Set(
            sections
                .filter((section) => ids.includes(section.academic_year_id))
                .map((section) => section.id),
        );

        onSectionChange(
            sectionIds.filter((id) => validSectionIds.has(id)),
        );
    }

    return (
        <div className="min-w-0 space-y-5">
            <div>
                <h3 className="text-base font-semibold">
                    Assign academic scope
                </h3>

                <p className="mt-1 text-sm text-muted-foreground">
                    Apply the selected scope to every student in this import.
                    Choose items by name; their database IDs are handled
                    automatically.
                </p>
            </div>

            <MultiSelect
                label="Departments"
                placeholder="Select one or more departments"
                options={departmentOptions}
                selectedIds={departmentIds}
                onChange={changeDepartments}
                loading={loadingDepartments}
                required
            />

            <MultiSelect
                label="Academic years"
                placeholder={
                    departmentIds.length > 0
                        ? "Select academic years (optional)"
                        : "Select departments first"
                }
                options={yearOptions}
                selectedIds={academicYearIds}
                onChange={changeAcademicYears}
                disabled={
                    departmentIds.length === 0 ||
                    loadingDepartments ||
                    loadingYears
                }
                loading={loadingYears}
            />

            <MultiSelect
                label="Sections"
                placeholder={
                    academicYearIds.length > 0
                        ? "Select sections (optional)"
                        : "Select academic years first"
                }
                options={sectionOptions}
                selectedIds={sectionIds}
                onChange={onSectionChange}
                disabled={
                    academicYearIds.length === 0 ||
                    loadingYears ||
                    loadingSections
                }
                loading={loadingSections}
            />

            {error && (
                <div
                    role="alert"
                    className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
                >
                    {error}
                </div>
            )}

            {departmentIds.length === 0 && (
                <p className="text-sm text-amber-600">
                    Select at least one department before importing students.
                </p>
            )}
        </div>
    );
}