'use client'

import { useState } from 'react'
import { AddDialog, Switch, useAutoSave } from '@/components/admin-form'
import { FOODTRUCK_SECTIONS, type FoodtruckItem, type FoodtruckSection } from '@/lib/db/schema'
import { saveFoodtruckFormula, saveFoodtruckItem } from '../../actions'

const on = (value: boolean) => (value ? 'on' : null)
const euros = (cents: number) => (cents / 100).toFixed(2).replace('.', ',')

function SectionOptions() {
  return FOODTRUCK_SECTIONS.map((s) => (
    <option key={s} value={s}>
      {s}
    </option>
  ))
}

/** A food truck menu item: saves itself (fields on blur, section and switch right away). */
export function FoodtruckItemEditor({ item }: { item: FoodtruckItem }) {
  const [active, setActive] = useState(item.active)
  const [section, setSection] = useState<FoodtruckSection>(item.section)
  const { formProps, save, onBlur } = useAutoSave(saveFoodtruckItem, () => ({ active: on(active) }))

  return (
    <form {...formProps} className={`card space-y-3 transition-opacity ${active ? '' : 'opacity-60'}`}>
      <input type='hidden' name='id' value={item.id} />
      <div className='flex items-end gap-4'>
        <label className='block min-w-0 flex-1'>
          <span className='label'>Nom</span>
          <input name='name' required defaultValue={item.name} onBlur={onBlur} className='input mt-1' />
        </label>
        <Switch
          label='En vente'
          checked={active}
          onChange={(next) => {
            setActive(next)
            save({ active: on(next) })
          }}
        />
      </div>
      <div className='grid grid-cols-[1fr_1fr_5rem] gap-3'>
        <label>
          <span className='label'>Prix (€)</span>
          <input
            name='price'
            required
            inputMode='decimal'
            defaultValue={euros(item.priceCents)}
            onBlur={onBlur}
            className='input mt-1'
          />
        </label>
        <label>
          <span className='label'>Catégorie</span>
          <select
            name='section'
            value={section}
            onChange={(e) => {
              setSection(e.target.value as FoodtruckSection)
              // The new value is in the form only after this render: send it explicitly.
              save({ section: e.target.value })
            }}
            className='input mt-1'
          >
            <SectionOptions />
          </select>
        </label>
        <label>
          <span className='label'>Ordre</span>
          <input name='position' type='number' defaultValue={item.position} onBlur={onBlur} className='input mt-1' />
        </label>
      </div>
      <label className='block'>
        <span className='label'>Ingrédients (séparés par des virgules)</span>
        <input
          name='ingredients'
          placeholder='Ex : Sauce Suricate, Cheddar, Salade'
          defaultValue={item.ingredients.join(', ')}
          onBlur={onBlur}
          className='input mt-1'
        />
      </label>
    </form>
  )
}

export function FormulaPriceEditor({ name, priceCents }: { name: string; priceCents: number }) {
  const { formProps, onBlur } = useAutoSave(saveFoodtruckFormula)
  return (
    <form {...formProps} className='card mt-3 flex items-end gap-4'>
      <p className='min-w-0 flex-1 text-sm text-neutral-600'>
        {name}. Appliquée toute seule quand elle fait baisser le prix.
      </p>
      <label className='w-28 shrink-0'>
        <span className='label'>Prix (€)</span>
        <input
          name='formulaPrice'
          required
          inputMode='decimal'
          defaultValue={euros(priceCents)}
          onBlur={onBlur}
          className='input mt-1'
        />
      </label>
    </form>
  )
}

export function NewFoodtruckItemButton() {
  return (
    <AddDialog buttonLabel='Ajouter un produit' title='Nouveau produit (food truck)' action={saveFoodtruckItem}>
      {/* New items are on sale right away, at the end of their section. */}
      <input type='hidden' name='active' value='on' />
      <input type='hidden' name='position' value='99' />
      <div className='grid grid-cols-[1fr_7rem] gap-3'>
        <label>
          <span className='label'>Nom</span>
          <input name='name' required className='input mt-1' />
        </label>
        <label>
          <span className='label'>Prix (€)</span>
          <input name='price' required inputMode='decimal' placeholder='10,50' className='input mt-1' />
        </label>
      </div>
      <label className='block'>
        <span className='label'>Catégorie</span>
        <select name='section' defaultValue='Burgers' className='input mt-1'>
          <SectionOptions />
        </select>
      </label>
      <label className='block'>
        <span className='label'>Ingrédients (séparés par des virgules)</span>
        <input name='ingredients' placeholder='Ex : Sauce Suricate, Cheddar, Salade' className='input mt-1' />
      </label>
    </AddDialog>
  )
}
