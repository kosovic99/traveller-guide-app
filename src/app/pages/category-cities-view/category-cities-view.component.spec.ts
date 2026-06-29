import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';

import { CategoryCitiesViewComponent } from './category-cities-view.component';

describe('CategoryCitiesViewComponent', () => {
  let component: CategoryCitiesViewComponent;
  let fixture: ComponentFixture<CategoryCitiesViewComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RouterTestingModule, CategoryCitiesViewComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CategoryCitiesViewComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
