import { PlaceCards } from '@/components/marketing/contact/place-cards';

export default function Demo() {
  return (
    <div className="flex min-h-[520px] w-full items-center">
      <div className="w-full">
        <PlaceCards
          heading="Where to find us"
          lead="Four offices, one team. Pick a place to see it on the field."
          defaultPlace={0}
          clock
          openFrom={9}
          openTo={18}
          openLabel="Open now"
          closedLabel="Closed now"
          autoplay={false}
          interval={5}
        />
      </div>
    </div>
  );
}
