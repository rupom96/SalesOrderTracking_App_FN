import { Link, NavLink } from 'react-router-dom';
import { BiAnalyse } from 'react-icons/bi';
import { MdOutlineCancel } from 'react-icons/md';
import { FiShoppingBag } from 'react-icons/fi';
import { Tooltip } from '@mui/material';
import type { ReactNode } from 'react';

import {
  useAppDispatch,
  useAppSelector,
} from '../../application/Redux/store/store.js';
import {
  toggleActiveMenu,
  falsifyActiveMenu,
} from '../../application/Redux/slices/ActiveMenuSlice.js';

interface ILinks {
  name?: string;
  path?: string;
  icon?: ReactNode;
  sublinks?: ILinks[];
}

interface IAllLinks {
  title?: string;
  links?: ILinks[];
}

const Sidebar = () => {
  const allLinks: IAllLinks[] = [
    {
      title: 'Bizness Roots',
      links: [
        {
          name: 'Sales Order Tracking',
          path: 'salesOrderTracking',
          icon: <FiShoppingBag />,
        },
        {
          name: 'Sales Order Summary',
          path: 'salesOrderSummary',
          icon: <FiShoppingBag />,
        },
      ],
    },
  ];

  const activeMenu = useAppSelector((state) => state.activeMenu.active);
  const screenSize = useAppSelector((state) => state.screenSize.size);
  const currentColor = useAppSelector((state) => state.currentColor.color);
  const dispatch = useAppDispatch();

  const handleCloseSidebar = () => {
    if (activeMenu && screenSize && screenSize <= 900) {
      dispatch(falsifyActiveMenu());
    }
  };

  const activeLink =
    'flex items-center gap-5 pl-4 pt-3 pb-2.5 rounded-lg text-white text-md m-2';

  const normalLink =
    'flex items-center gap-5 pl-4 pt-3 pb-2.5 rounded-lg text-md text-gray-700 transform-all duration-300 dark:text-gray-200 dark:hover:text-black hover:scale-105 hover:bg-light-gray m-2';

  const subactiveLink =
    'flex items-center gap-5 pl-9 pt-2 pb-2.5 rounded-lg text-white text-md m-2';

  const subnormalLink =
    'flex items-center gap-5 pl-9 pt-3 pb-2.5 rounded-lg text-md text-gray-700 transform-all duration-300 dark:text-gray-200 dark:hover:text-black hover:scale-105 hover:bg-light-gray m-2';

  return (
    <div className="ml-3 scroller h-screen md:overflow-hidden overflow-auto md:hover:overflow-auto pb-10">
      {activeMenu && (
        <>
          <div className="flex justify-between items-center">
            <Link
              to="/"
              className="items-center gap-3 ml-3 mt-4 flex text-xl font-extrabold tracking-tight dark:text-white text-slate-900"
              onClick={handleCloseSidebar}
            >
              <div className="hover:animate-pulse flex items-center gap-5">
                <BiAnalyse />
                <span>Bizness Roots 24</span>
              </div>
            </Link>

            <Tooltip title="Menu" placement="top-start" arrow>
              <button
                type="button"
                aria-label="Menu"
                onClick={() => dispatch(toggleActiveMenu())}
                className="text-xl rounded-full p-3 hover:bg-light-gray mt-4 block md:hidden"
              >
                <MdOutlineCancel />
              </button>
            </Tooltip>
          </div>

          <div className="mt-10">
            {allLinks.map((item) => (
              <div key={item.title}>
                <p className="text-gray-400 dark:text-gray-400 m-3 mt-4 uppercase">
                  {item.title}
                </p>

                {item?.links?.map((link) => (
                  <div key={link.name}>
                    {!link.sublinks && (
                      <NavLink
                        to={`/${link.path}`}
                        onClick={handleCloseSidebar}
                        style={({ isActive }) => ({
                          backgroundColor: isActive ? currentColor : '',
                        })}
                        className={({ isActive }) =>
                          isActive ? activeLink : normalLink
                        }
                      >
                        {link.icon}
                        <span className="capitalize">{link.name}</span>
                      </NavLink>
                    )}

                    {link.sublinks && (
                      <div className="accordion" id="menuAccordion">
                        <div className="accordion-item">
                          <button
                            className="accordion-button menu-accordion-button collapsed relative flex items-center w-[94%] gap-5 px-4 pt-3 pb-2.5 rounded-lg text-md transform-all duration-300 hover:scale-105 dark:text-gray-200 dark:hover:text-black hover:bg-light-gray m-2 text-base text-gray-700 text-left"
                            type="button"
                            data-bs-toggle="collapse"
                            data-bs-target={`#${link.name}`}
                            aria-expanded="false"
                            aria-controls={link.name}
                          >
                            {link.icon}
                            <span className="capitalize">{link.name}</span>
                          </button>

                          <div
                            id={link.name}
                            className="accordion-collapse collapse"
                            aria-labelledby={link.name}
                            data-bs-parent="#menuAccordion"
                          >
                            <div className="accordion-body">
                              {link.sublinks.map((sublink) => (
                                <NavLink
                                  to={`/${sublink.path}`}
                                  key={sublink.name}
                                  onClick={handleCloseSidebar}
                                  style={({ isActive }) => ({
                                    backgroundColor: isActive
                                      ? currentColor
                                      : '',
                                  })}
                                  className={({ isActive }) =>
                                    isActive ? subactiveLink : subnormalLink
                                  }
                                >
                                  {sublink.icon}
                                  <span className="capitalize">
                                    {sublink.name}
                                  </span>
                                </NavLink>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export default Sidebar;
